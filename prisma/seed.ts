/**
 * Seed: realistic, CLEARLY-MARKED SAMPLE data for demonstration.
 *   npm run db:seed            (SEED_PARTNER_LIMIT=40 by default; 0 skips the partner import)
 *
 * - Monàra festive hampers from the supplied photography (assets/seed/hampers)
 * - Monàra cakes from the supplied product photography (assets/seed/cakes-monarch)
 * - First batch of June Flowers products via the partner sync + image curation pipeline
 * - Sample bundles, add-ons, delivery zones, cake pricing, policies (for legal review), FAQs
 */
import { PrismaClient, type ProductType } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { CHOCOLATES, CAKE_ADDONS, CAKE_FILLINGS, CAKE_FLAVOURS, CAKE_SIZES, CATEGORIES, COLLECTIONS, HAMPERS, HAMPER_IMAGE_NOTES, JUNE_MAPPING, LEGACY_DEMO_CAKE_SLUGS, OCCASIONS, SLOTS, ZONES } from "./seed-data";
import { seedCatalogue } from "./seed-catalogue";
import { FAQS, POLICIES, TESTIMONIALS } from "./seed-content";
import { analyze, dHash } from "../src/lib/images/analyze";
import { makeRenditions } from "../src/lib/images/process";
import { DEFAULT_SETTINGS } from "../src/lib/settings";
import { storage } from "../src/lib/storage";
import { runPartnerSync, applyPublishRule } from "../src/lib/partner/sync";
import { writePartnerReport } from "../scripts/partner-report";
import { WORDMARK } from "../src/components/brand/wordmark-paths";

const db = new PrismaClient();
const ROOT = process.cwd();
const AED = (n: number) => Math.round(n * 100);

async function main() {
  console.log("🌿 Seeding Monàra sample data…");

  // ── Settings ──
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db.setting.upsert({ where: { key }, update: {}, create: { key, value: value as never } });
  }

  // ── Taxonomy ──
  const catIds: Record<string, string> = {};
  for (const [i, c] of CATEGORIES.entries()) {
    const parentId = "parent" in c ? catIds[c.parent] : null;
    const row = await db.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, nameAr: c.nameAr, parentId, productType: c.type as ProductType },
      create: {
        slug: c.slug,
        name: c.name,
        nameAr: c.nameAr,
        parentId,
        productType: c.type as ProductType,
        sortOrder: "sort" in c ? c.sort : i,
        isEnquiry: "isEnquiry" in c ? Boolean(c.isEnquiry) : false,
        description: "description" in c ? c.description : null,
        descriptionAr: "descriptionAr" in c ? c.descriptionAr : null,
      },
    });
    catIds[c.slug] = row.id;
  }
  const colIds: Record<string, string> = {};
  for (const [i, c] of COLLECTIONS.entries()) {
    const row = await db.collection.upsert({ where: { slug: c.slug }, update: {}, create: { ...c, sortOrder: i } });
    colIds[c.slug] = row.id;
  }
  const occIds: Record<string, string> = {};
  for (const [i, [slug, name, nameAr, corporate]] of OCCASIONS.entries()) {
    const row = await db.occasion.upsert({ where: { slug }, update: {}, create: { slug, name, nameAr, corporate, sortOrder: i } });
    occIds[slug] = row.id;
  }

  // ── Delivery ──
  for (const z of ZONES) {
    const zone = await db.deliveryZone.upsert({ where: { emirate: z.emirate }, update: {}, create: { ...z, isPlaceholder: true } });
    if (!(await db.deliverySlot.count({ where: { zoneId: zone.id } }))) {
      await db.deliverySlot.createMany({ data: SLOTS.map((s) => ({ ...s, zoneId: zone.id, capacity: 15 })) });
    }
  }
  if (!(await db.blackoutDate.count())) {
    await db.blackoutDate.create({ data: { date: new Date("2027-01-01"), reason: "Sample blackout — New Year's Day (edit in Admin → Delivery)" } });
  }

  // ── Users ──
  const pw = process.env.SEED_ADMIN_PASSWORD ?? "MonarchAdmin!2026";
  const hash = await bcrypt.hash(pw, 11);
  await db.user.upsert({ where: { email: "admin@monarch.local" }, update: {}, create: { email: "admin@monarch.local", name: "Monàra Admin", role: "admin", passwordHash: hash } });
  await db.user.upsert({ where: { email: "staff@monarch.local" }, update: {}, create: { email: "staff@monarch.local", name: "Gifting Team", role: "staff", passwordHash: hash } });
  const makerUser = await db.user.upsert({
    where: { email: "cakes@monarch.local" },
    update: {},
    create: { email: "cakes@monarch.local", name: "Cake Studio", role: "cake_maker", passwordHash: hash },
  });

  // ── Custom cake configuration (sample prices) ──
  for (const [i, [slug, name, nameAr, price]] of CAKE_FLAVOURS.entries())
    await db.cakeFlavour.upsert({ where: { slug }, update: {}, create: { slug, name, nameAr, pricePerKgFils: price, sortOrder: i } });
  for (const [slug, name, nameAr, kind, price] of CAKE_FILLINGS)
    await db.cakeFilling.upsert({ where: { slug: `${kind}-${slug}` }, update: {}, create: { slug: `${kind}-${slug}`, name, nameAr, kind, priceFils: price } });
  for (const [i, [slug, label, kg, servings, lead]] of CAKE_SIZES.entries())
    await db.cakeSize.upsert({ where: { slug }, update: {}, create: { slug, label, kg, servings, leadHours: lead, sortOrder: i } });
  for (const [slug, name, nameAr, price, complexity] of CAKE_ADDONS)
    await db.cakeAddon.upsert({ where: { slug }, update: {}, create: { slug, name, nameAr, priceFils: price, complexity } });
  if (!(await db.cakeMaker.count())) {
    await db.cakeMaker.create({ data: { name: "Cake Studio", whatsapp: "971543639718", email: "cakes@monara.local", userId: makerUser.id, routing: { emirates: [] } } });
  }

  // ── Partner source: June Flowers ──
  const june = await db.partnerSource.upsert({
    where: { key: "june_flowers" },
    update: {},
    create: {
      key: "june_flowers",
      name: "June Flowers",
      baseUrl: "https://www.juneflowers.ae",
      adapter: process.env.PARTNER_ADAPTER ?? "woo_store_api",
      enabled: true,
      defaultMarkupPct: 0, // ⚠ business decision — set in Admin → Partner sync → Markup
      cutoffTime: null, // ⚠ confirm June Flowers' same-day cutoff
      emiratesServed: ["dubai", "abu_dhabi", "sharjah", "ajman"],
      fulfilmentEmail: "orders@partner.example",
      writtenPermissionConfirmed: false,
      imageTermsNote: "Verbal agreement to list all products. Awaiting written confirmation of data & image-use terms.",
    },
  });
  for (const [slug, m] of Object.entries(JUNE_MAPPING)) {
    await db.partnerCategoryMapping.upsert({
      where: { sourceId_partnerCategory: { sourceId: june.id, partnerCategory: slug } },
      update: {},
      create: { sourceId: june.id, partnerCategory: slug, categoryId: m.category ? catIds[m.category] : null, occasionSlug: m.occasion ?? null, ignore: Boolean(m.ignore) },
    });
  }

  // ── Monàra hampers (supplied photography) ──
  for (const [i, h] of HAMPERS.entries()) {
    const exists = await db.product.findUnique({ where: { slug: h.slug } });
    if (exists) continue;
    const product = await db.product.create({
      data: {
        slug: h.slug,
        type: "hamper",
        status: "draft",
        source: "monarch",
        audience: "both",
        isSample: true,
        name: h.name,
        nameAr: h.nameAr,
        shortDescription: h.short,
        shortDescriptionAr: h.shortAr,
        description: `${h.short} Each hamper is hand-assembled in our UAE studio, wrapped and finished with a handwritten-style message card.\n\nContents shown reflect the photographed hamper; items may be substituted with equivalent or better products subject to availability.`,
        descriptionAr: `${h.shortAr} تُجمَّع كل سلة يدويًا في استوديونا في الإمارات وتُغلَّف مع بطاقة رسالة.\n\nتعكس المحتويات السلة المصوّرة، وقد تُستبدل بعض المنتجات بأخرى مماثلة أو أفضل حسب التوفّر.`,
        whatsInside: h.inside,
        dietary: h.dietary ?? [],
        halal: "confirm",
        allergens: "Contains or may contain nuts, gluten, dairy, soy. Check individual labels. (Sample — confirm per hamper.)",
        careInfo: "Store in a cool, dry place away from direct sunlight. Consume perishable items by the dates shown on each pack.",
        priceFils: AED(h.price),
        priceIsPlaceholder: h.priceIsPlaceholder,
        availability: "made_to_order",
        leadTimeHours: 24,
        sameDayEligible: false,
        emiratesServed: [],
        minCorporateQty: h.minCorporateQty ?? null,
        tieredPricing: h.tiers ? h.tiers.map((t) => ({ minQty: t.minQty, priceFils: AED(t.price) })) : undefined,
        personalisation: { card: true, recipientName: true, ribbon: ["Antique brass", "Olive velvet", "Plum satin", "Ivory"], branding: true },
        suitableFor: h.suitableFor,
        bestSeller: Boolean(h.bestSeller),
        newArrival: Boolean(h.newArrival),
        featured: Boolean(h.featured),
        sortOrder: i,
        seoTitle: `${h.name} — Luxury Hamper Delivery UAE | Monàra`,
        seoDescription: h.short,
        categories: { create: h.categories.map((c) => ({ categoryId: catIds[c] })) },
        collections: { create: h.collections.map((c) => ({ collectionId: colIds[c] })) },
        occasions: { create: h.occasions.map((o) => ({ occasionId: occIds[o] })) },
      },
    });
    for (const [j, file] of h.images.entries()) {
      let buf: Buffer = fs.readFileSync(path.join(ROOT, "assets/seed/hampers", file));
      const note = HAMPER_IMAGE_NOTES[file];
      if (note?.crop) buf = await sharp(buf).extract(note.crop).toBuffer();
      const v = await analyze(buf, { preferLightBackground: false }); // Monàra's editorial dark styling is intentional
      const status = note?.status ?? (v.flags.includes("too_small") ? "rejected" : "approved");
      const r = await makeRenditions(buf, `monarch/hampers/${h.slug}`, { metrics: v.metrics });
      await db.productImage.create({
        data: {
          productId: product.id,
          status,
          score: v.score,
          reason: note ? note.reason : `Monàra photography (staff upload). ${v.reasons.join("; ")}`,
          metrics: v.metrics as never,
          phash: await dHash(buf),
          source: "monarch_upload",
          sourceUrl: `assets/seed/hampers/${file}`,
          ...r,
          alt: `${h.name} — ${h.short}`,
          altAr: h.nameAr,
          sortOrder: j,
          isPrimary: j === 0 && status === "approved",
        },
      });
    }
    await applyPublishRule(product.id);
    process.stdout.write(".");
  }
  console.log(" hampers ✓");

  // ── Monàra chocolates (supplied product photography) ──
  for (const [i, c] of CHOCOLATES.entries()) {
    if (await db.product.findUnique({ where: { slug: c.slug } })) continue;
    const product = await db.product.create({
      data: {
        slug: c.slug,
        type: "chocolate",
        status: "draft",
        source: "monarch",
        audience: "both",
        isSample: true,
        name: c.name,
        nameAr: c.nameAr,
        shortDescription: c.short,
        shortDescriptionAr: c.shortAr,
        description: `${c.short}

${c.pieces}. Each piece is wrapped by hand in our UAE studio and arranged on the day of delivery. Wrapping colours can be matched to your occasion or company colours on request.`,
        descriptionAr: `${c.shortAr}

تُغلَّف كل قطعة يدويًا في استوديو الإمارات وتُنسَّق يوم التوصيل، ويمكن مطابقة ألوان التغليف مع مناسبتك أو ألوان شركتك عند الطلب.`,
        whatsInside: [{ item: `Assorted filled chocolates (${c.pieces})` }, { item: "Gilded serving tray / keepsake box" }] as never,
        dietary: [],
        halal: "confirm",
        allergens: "Contains milk and soy; may contain nuts and gluten. (Sample — confirm with the chocolatier.)",
        careInfo: "Store in a cool, dry place (16–20°C), away from direct sunlight. Best enjoyed within 3 weeks.",
        priceFils: AED(c.price),
        priceIsPlaceholder: true,
        availability: "made_to_order",
        leadTimeHours: 24,
        sameDayEligible: false,
        emiratesServed: ["dubai", "sharjah", "ajman", "abu_dhabi"],
        personalisation: { card: true, recipientName: true },
        suitableFor: ["client_appreciation", "eid"],
        bestSeller: Boolean(c.bestSeller),
        newArrival: Boolean(c.newArrival),
        sortOrder: i,
        categories: { create: c.categories.map((s) => ({ categoryId: catIds[s] })) },
        occasions: { create: c.occasions.filter((o) => occIds[o]).map((o) => ({ occasionId: occIds[o] })) },
      },
    });
    const buf = fs.readFileSync(path.join(ROOT, "assets/seed/chocolates", `${c.image}.jpg`));
    const v = await analyze(buf, { preferLightBackground: false });
    const r = await makeRenditions(buf, `monarch/chocolates/${c.slug}`, { metrics: v.metrics });
    await db.productImage.create({
      data: {
        productId: product.id,
        status: "approved",
        score: Math.max(v.score, 80),
        reason: `Monàra product photography (staff upload). ${v.reasons.join("; ")}`,
        metrics: v.metrics as never,
        phash: await dHash(buf),
        source: "monarch_upload",
        sourceUrl: `assets/seed/chocolates/${c.image}.jpg`,
        ...r,
        alt: `${c.name} — ${c.short}`,
        altAr: c.nameAr,
        isPrimary: true,
      },
    });
    await applyPublishRule(product.id);
  }
  console.log("chocolates ✓");

  // ── Add-on: personalised card (generated artwork) ──
  let card = await db.product.findUnique({ where: { slug: "personalised-message-card" } });
  if (!card) {
    card = await db.product.create({
      data: {
        slug: "personalised-message-card",
        type: "addon",
        status: "draft",
        source: "monarch",
        isSample: true,
        name: "Personalised Message Card",
        nameAr: "بطاقة رسالة مخصّصة",
        shortDescription: "A letterpress-style card on heavyweight cream stock, with your message printed in Monàra's signature serif.",
        shortDescriptionAr: "بطاقة على ورق كريمي فاخر برسالتك المطبوعة بخط مونارا المميّز.",
        priceFils: AED(25),
        priceIsPlaceholder: true,
        availability: "in_stock",
        personalisation: { card: true },
        dietary: [],
        suitableFor: [],
        emiratesServed: [],
        categories: { create: [{ categoryId: catIds["gift-addons"] }, { categoryId: catIds["bundles"] }] },
      },
    });
    const cardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
      <rect width="1200" height="1500" fill="#E6DAC2"/>
      <g transform="rotate(-4 600 760)"><rect x="230" y="260" width="740" height="980" rx="10" fill="#FBF6EA" stroke="#C2A676" stroke-width="2"/>
      <rect x="262" y="292" width="676" height="916" rx="4" fill="none" stroke="#C2A676" stroke-opacity=".6"/>
      <g transform="translate(${600 - (WORDMARK.width * 0.5) / 2} 380) scale(0.5)" fill="#4A1626"><path d="${WORDMARK.main}"/><path d="${WORDMARK.sub}"/></g>
      <line x1="470" y1="560" x2="730" y2="560" stroke="#8A6A3A" stroke-opacity=".7"/>
      <g fill="#5F5450" opacity=".55"><rect x="360" y="660" width="480" height="10" rx="5"/><rect x="390" y="710" width="420" height="10" rx="5"/><rect x="420" y="760" width="360" height="10" rx="5"/></g></g></svg>`;
    const buf = await sharp(Buffer.from(cardSvg)).jpeg({ quality: 92 }).toBuffer();
    const r = await makeRenditions(buf, "monarch/addons/card", { focus: "centre" });
    await db.productImage.create({
      data: { productId: card.id, status: "approved", score: 90, reason: "Generated placeholder artwork — replace with product photography", source: "generated", isPlaceholder: true, ...r, alt: "Monàra message card", isPrimary: true },
    });
    await applyPublishRule(card.id);
  }

  // ── Partner first batch ──
  const limit = Number(process.env.SEED_PARTNER_LIMIT ?? 0);
  if (limit > 0 && !(await db.product.count({ where: { partnerSourceId: june.id } }))) {
    console.log(`Importing first batch of ${limit} June Flowers products (polite, throttled)…`);
    try {
      await runPartnerSync({ sourceKey: "june_flowers", trigger: "seed", limit, actor: "seed", log: (s) => console.log("  ·", s.slice(0, 160)) });
    } catch (e) {
      console.warn("⚠ Partner import skipped:", (e as Error).message);
    }
  }

  // ── Cakes & flowers (client photography) ──
  await seedCatalogue(db);

  // ── Content ──
  for (const p of POLICIES) await db.policy.upsert({ where: { slug: p.slug }, update: {}, create: { ...p, needsLegalReview: true } });
  if (!(await db.faq.count()))
    await db.faq.createMany({ data: FAQS.map(([group, question, questionAr, answer, answerAr], i) => ({ group, question, questionAr, answer, answerAr, sortOrder: i })) });
  if (!(await db.testimonial.count())) await db.testimonial.createMany({ data: TESTIMONIALS.map((t, i) => ({ ...t, sortOrder: i, isPlaceholder: true, approved: false })) });
  if (!(await db.banner.count())) {
    const hero = await makeRenditions(fs.readFileSync(path.join(ROOT, "assets/seed/hampers/hamper20.jpeg")), "monarch/banners/festive", { focus: "centre" });
    await db.banner.createMany({
      data: [
        {
          title: "The Festive Collection",
          titleAr: "مجموعة موسم الأعياد",
          subtitle: "Keepsake hampers for clients, teams and home — order by 18 December for pre-Christmas delivery.",
          subtitleAr: "سلال تذكارية للعملاء وفرق العمل والمنزل.",
          ctaLabel: "Explore the collection",
          ctaLabelAr: "اكتشف المجموعة",
          ctaHref: "/collections/festive",
          imageUrl: storage().publicUrl(hero.storageKey),
          startsAt: new Date("2026-11-20T00:00:00+04:00"),
          endsAt: new Date("2027-01-02T00:00:00+04:00"),
        },
        {
          title: "Ramadan & Eid Gifting",
          titleAr: "هدايا رمضان والعيد",
          subtitle: "Elegant, halal-conscious gifts for colleagues and clients. (Scheduled sample banner.)",
          subtitleAr: "هدايا راقية تراعي الحلال للزملاء والعملاء.",
          ctaLabel: "Plan your Ramadan gifting",
          ctaLabelAr: "خطّط لهدايا رمضان",
          ctaHref: "/collections/ramadan-eid",
          startsAt: new Date("2027-01-25T00:00:00+04:00"),
          endsAt: new Date("2027-03-15T00:00:00+04:00"),
        },
      ],
    });
  }

  await writePartnerReport(db);
  console.log(`\n✅ Seed complete.\n   Admin: admin@monarch.local / ${pw}  (change immediately)\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
