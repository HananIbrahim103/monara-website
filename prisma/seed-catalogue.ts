/**
 * Ready-made cakes, flowers and gift sets (client photography, December 2026). Prices are SAMPLE.
 * Safe to run repeatedly: products are only created once; older ones are
 * archived (never deleted), so past orders keep their history.
 */
import type { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";
import { dHash } from "../src/lib/images/analyze";
import { makeRenditions } from "../src/lib/images/process";
import { CAKE_ADDONS, CATEGORIES } from "./seed-data";

const AED = (n: number) => Math.round(n * 100);

interface Item {
  slug: string;
  name: string;
  nameAr: string;
  price: number;
  short: string;
  shortAr: string;
  occasions: string[];
  /** file → what the picture shows (first = main picture) */
  images: [string, string][];
  bestSeller?: boolean;
}
interface CakeItem extends Item {
  kind: "bento" | "customisable";
}

const VARIANTS = (base: string, f: string) =>
  [
    [f, "plain cake"],
    [base === "choc" ? "cake-choc-chocolates" : `${base}-chocolates`, "with chocolates"],
    [`${base}-flowers`, "with fresh flowers"],
    [`${base}-topper`, "with a topper"],
    [`${base}-candles`, "with candles"],
  ] as [string, string][];

export const NEW_CAKES: CakeItem[] = [
  { slug: "ombre-buttercream-cake", kind: "customisable", name: "Blue Ombré Buttercream Cake", nameAr: "كيك أومبريه أزرق", price: 190, short: "A plain 1 kg cake in blue ombré buttercream, ready for your add-ons.", shortAr: "كيك سادة 1 كجم بكريمة زرقاء متدرّجة، جاهز لإضافاتك.", occasions: ["birthday", "congratulations", "new-baby"], images: VARIANTS("ombre", "ombre"), bestSeller: true },
  { slug: "ribbed-chocolate-cake", kind: "customisable", name: "Chocolate Ganache Cake", nameAr: "كيك غاناش الشوكولاتة", price: 190, short: "A plain 1 kg cake covered in dark chocolate ganache, ready for your add-ons.", shortAr: "كيك سادة 1 كجم مغطّى بغاناش الشوكولاتة الداكنة، جاهز لإضافاتك.", occasions: ["birthday", "anniversary", "thank-you"], images: VARIANTS("choc", "cake-choc"), bestSeller: true },
  { slug: "ivory-piped-cake", kind: "bento", name: "Ivory Piped Bento Cake", nameAr: "كيك بينتو عاجي", price: 120, short: "A little ivory buttercream cake with a piped border.", shortAr: "كيك صغير بكريمة عاجية وحواف مزخرفة.", occasions: ["birthday", "anniversary", "mothers-day"], images: [["cake-cream", "piped border"]] },
  { slug: "crimson-ribbon-cake", kind: "bento", name: "Crimson Ribbon Bento Cake", nameAr: "كيك عيد ميلاد بشرائط قرمزية", price: 125, short: "Ivory buttercream with satin ribbon bows, tiny hearts and “happy birthday” in script.", shortAr: "كريمة عاجية مع شرائط ساتان وقلوب صغيرة وعبارة عيد ميلاد سعيد.", occasions: ["birthday"], images: [["cake-bows", "satin ribbon bows"]], bestSeller: true },
  { slug: "rose-garden-pot-cake", kind: "bento", name: "Rose Pot Bento Cake", nameAr: "كيك أصيص الورد", price: 125, short: "A textured white cake planted with long-stem red roses and finished with a gold birthday script.", shortAr: "كيك أبيض مزيّن بورود حمراء طويلة وعبارة ذهبية.", occasions: ["birthday", "anniversary", "valentines"], images: [["cake-rosepot", "with red roses"]] },
  { slug: "sage-gypsophila-cake", kind: "bento", name: "Sage & Baby's Breath Bento Cake", nameAr: "كيك المريمية والجبسوفيلا", price: 125, short: "Soft sage buttercream ringed with fresh baby's breath.", shortAr: "كريمة بلون المريمية محاطة بزهور الجبسوفيلا الطبيعية.", occasions: ["birthday", "thank-you"], images: [["cake-sage", "with baby's breath"]] },
  { slug: "love-you-cake", kind: "bento", name: "Love You Bento Cake", nameAr: "كيك أحبك", price: 125, short: "Swirled white buttercream with little red hearts and “love you” in script.", shortAr: "كريمة بيضاء مع قلوب حمراء صغيرة وعبارة أحبك.", occasions: ["valentines", "anniversary"], images: [["cake-loveyou", "love you"]] },
  { slug: "mama-cake", kind: "bento", name: "Mama Crossword Bento Cake", nameAr: "كيك ماما", price: 125, short: "White buttercream with a piped MAMA crossword and red hearts.", shortAr: "كريمة بيضاء مع كلمات متقاطعة وقلوب حمراء.", occasions: ["mothers-day", "birthday"], images: [["cake-mama", "MAMA crossword"]] },
  { slug: "bento-heart-smile", kind: "bento", name: "Heart Smile Bento Cake", nameAr: "كيك بينتو الابتسامة", price: 120, short: "A little white cake with a piped smile and two red heart cheeks.", shortAr: "كيك أبيض صغير بابتسامة وقلبين أحمرين.", occasions: ["birthday", "thank-you", "get-well"], images: [["cake-smile", "heart smile"]], bestSeller: true },
  { slug: "bento-next-year", kind: "bento", name: "Goodbye Twenties Bento Cake", nameAr: "كيك بينتو وداع العشرينات", price: 120, short: "A hand-drawn joke for a big birthday: 29 going over the edge.", shortAr: "رسمة مرحة لعيد ميلاد مميّز.", occasions: ["birthday"], images: [["cake-cliff", "hand-drawn 29 to 30"]] },
  { slug: "bento-still-look-20", kind: "bento", name: "You Still Look 20 Bento Cake", nameAr: "كيك بينتو ما زلت في العشرين", price: 120, short: "“You still look 20… from a distance, in the dark.”", shortAr: "كيك مرح لعيد الميلاد.", occasions: ["birthday"], images: [["cake-look20", "you still look 20"]] },
  { slug: "bento-my-love", kind: "bento", name: "Happy Birthday My Love Bento Cake", nameAr: "كيك بينتو عيد ميلاد سعيد حبيبي", price: 120, short: "A simple white lunchbox cake with hand-piped lettering and one red heart.", shortAr: "كيك أبيض بسيط بكتابة يدوية وقلب أحمر.", occasions: ["birthday", "anniversary"], images: [["cake-mylove", "happy birthday my love"]] },
  { slug: "bento-limited-edition", kind: "bento", name: "Limited Edition Bento Cake", nameAr: "كيك بينتو إصدار محدود", price: 125, short: "Chocolate buttercream with “Limited edition since 1987”.", shortAr: "كريمة الشوكولاتة مع عبارة إصدار محدود.", occasions: ["birthday"], images: [["cake-limited", "limited edition since 1987"]] },
  { slug: "bento-big-number", kind: "bento", name: "Painted Number Bento Cake", nameAr: "كيك بينتو الرقم", price: 125, short: "White buttercream with a brush-painted blue 26 and “happy birthday”.", shortAr: "كريمة بيضاء مع رقم أزرق مرسوم وعبارة عيد ميلاد سعيد.", occasions: ["birthday"], images: [["cake-26", "painted number"]] },
  { slug: "bento-balloon-party", kind: "bento", name: "Balloon Party Bento Cake", nameAr: "كيك بينتو حفلة البالونات", price: 125, short: "Piped balloons, sprinkles and a very happy party guest.", shortAr: "بالونات ورشّات ملوّنة وضيف سعيد.", occasions: ["birthday"], images: [["cake-party", "balloons"]], bestSeller: true },
];

export const NEW_FLOWERS: (Item & { category: string })[] = [
  { slug: "blush-hydrangea-bouquet", category: "bouquets", name: "Blush & Hydrangea Bouquet", nameAr: "باقة الورد الوردي والهيدرانجيا", price: 420, short: "Blush roses, blue hydrangea and eucalyptus in pink paper, set in our olive box.", shortAr: "ورود وردية وهيدرانجيا زرقاء وأوكالبتوس بورق وردي في علبتنا الزيتونية.", occasions: ["birthday", "new-baby", "mothers-day", "congratulations"], images: [["flower-blush", "blush roses and blue hydrangea"]], bestSeller: true },
  { slug: "ivory-hydrangea-bouquet", category: "bouquets", name: "Ivory & Green Hydrangea Bouquet", nameAr: "باقة عاجية وهيدرانجيا خضراء", price: 420, short: "Ivory roses, green hydrangea and eucalyptus in olive paper, set in our olive box.", shortAr: "ورود عاجية وهيدرانجيا خضراء وأوكالبتوس بورق زيتوني في علبتنا الزيتونية.", occasions: ["thank-you", "congratulations", "anniversary", "get-well"], images: [["flower-ivory", "ivory roses and green hydrangea"]], bestSeller: true },
  { slug: "pink-rose-hatbox", category: "box-of-flowers", name: "Pink Rose Box", nameAr: "صندوق الورد الوردي", price: 360, short: "Garden roses and spray roses in shades of pink, in our olive cylinder box.", shortAr: "ورود جوري وورود صغيرة بدرجات الوردي في صندوقنا الزيتوني.", occasions: ["anniversary", "valentines", "birthday", "mothers-day"], images: [["flower-pink-rose-box", "pink roses in an olive box"]], bestSeller: true },
];

const describe = (c: CakeItem) =>
  `${c.short}\n\n${c.kind === "bento" ? "Half-kilo lunchbox cake, about 4 inches across. This is a set design. You can add candles and a note." : "1 kg cake, about 6 inches across. Choose a topper, candles, fresh flowers or chocolates to finish it; each is charged on top of the cake."}`;
const cakeCats = (c: CakeItem) => ["cakes", c.kind === "bento" ? "bento-cakes" : "one-kg-cakes", c.kind === "bento" ? "set-design-cakes" : "customisable-cakes"];

/** Gift sets (client photography). Contents follow what is in each picture. */
export const GIFT_SETS: (Item & { category: string; inside: string[] })[] = [
  { slug: "yellow-roses-diffuser-set", category: "flowers-fragrance", name: "Yellow Roses, Diffuser & Chocolates", nameAr: "ورود صفراء ومعطّر وشوكولاتة", price: 590, short: "A yellow and white rose bouquet with a reed diffuser and a slim box of chocolates.", shortAr: "باقة ورود صفراء وبيضاء مع معطّر عيدان وعلبة شوكولاتة.", occasions: ["birthday", "thank-you", "congratulations"], images: [["yellow-roses-diffuser", "bouquet, reed diffuser and chocolates"]], inside: ["Yellow and white rose bouquet", "Reed diffuser", "Box of filled chocolates"], bestSeller: true },
  { slug: "bright-blooms-chocolates-set", category: "flowers-chocolates", name: "Bright Blooms & Chocolates", nameAr: "زهور زاهية وشوكولاتة", price: 420, short: "A cylinder box of bright mixed flowers with a decorated box of four chocolates.", shortAr: "صندوق زهور ملوّنة مع علبة مزخرفة من أربع قطع شوكولاتة.", occasions: ["birthday", "new-baby", "get-well"], images: [["bright-blooms-chocolates", "flower box and chocolates"]], inside: ["Cylinder box of mixed flowers", "Box of four chocolates"], bestSeller: true },
  { slug: "red-roses-truffles-set", category: "flowers-chocolates", name: "Red Roses & Truffle Box", nameAr: "ورود حمراء وعلبة ترافل", price: 460, short: "A hand-tied red rose bouquet with a large gold-lined box of chocolate truffles.", shortAr: "باقة ورود حمراء مع علبة كبيرة من ترافل الشوكولاتة.", occasions: ["valentines", "anniversary", "birthday"], images: [["red-roses-truffles", "red roses and truffles"]], inside: ["Red rose bouquet", "Gift box of assorted truffles"], bestSeller: true },
];

async function addImages(db: PrismaClient, productId: string, item: Item, dir: string, prefix: string) {
  for (const [k, [file, what]] of item.images.entries()) {
    const rel = `assets/seed/${dir}/${file}.jpg`;
    const buf = fs.readFileSync(path.join(process.cwd(), rel));
    const r = await makeRenditions(buf, `${prefix}/${item.slug}`, { focus: "centre" });
    await db.productImage.create({
      data: { productId, status: "approved", score: 90, reason: k && item.images.length > 1 ? "Add-on inspiration picture" : "Client product photography", phash: await dHash(buf), source: "monarch_upload", sourceUrl: rel, ...r, alt: `${item.name}, ${what}`, altAr: item.nameAr, isPrimary: k === 0, sortOrder: k },
    });
  }
}

export async function seedCatalogue(db: PrismaClient) {
  const cat: Record<string, string> = {};
  for (const [i, c] of CATEGORIES.entries()) {
    const parentId = "parent" in c ? cat[c.parent] : null;
    const row = await db.category.upsert({ where: { slug: c.slug }, update: { name: c.name, nameAr: c.nameAr }, create: { slug: c.slug, name: c.name, nameAr: c.nameAr, parentId, productType: c.type as never, sortOrder: i, isEnquiry: "isEnquiry" in c ? Boolean(c.isEnquiry) : false } });
    cat[c.slug] = row.id;
  }
  const occ = Object.fromEntries((await db.occasion.findMany()).map((o) => [o.slug, o.id]));
  for (const [slug, name, nameAr, price, complexity] of CAKE_ADDONS) await db.cakeAddon.upsert({ where: { slug }, update: {}, create: { slug, name, nameAr, priceFils: price, complexity } });

  // Retire everything the new photography replaces (archived, not deleted)
  const keep = [...NEW_CAKES, ...NEW_FLOWERS].map((x) => x.slug);
  const retired = await db.product.updateMany({ where: { type: { in: ["cake", "flowers"] }, slug: { notIn: keep }, status: { not: "archived" } }, data: { status: "archived", bestSeller: false, featured: false, newArrival: false } });
  // Otherwise the next partner import would put the old flowers back
  await db.partnerSource.updateMany({ where: { key: "june_flowers" }, data: { enabled: false } });

  for (const [i, c] of NEW_CAKES.entries()) {
    const bento = c.kind === "bento";
    const custom = c.kind === "customisable";
    const existing = await db.product.findUnique({ where: { slug: c.slug }, include: { images: true } });
    if (existing) {
      const was = (existing.personalisation as { cake?: { customisable: boolean; weight: string } } | null)?.cake;
      if (was?.weight === (bento ? "½ kg" : "1 kg") && was.customisable === custom && existing.name === c.name) continue;
      // Reclassified: refresh size, price, wording, categories and which pictures show
      await db.product.update({
        where: { id: existing.id },
        data: {
          name: c.name, nameAr: c.nameAr, shortDescription: c.short, shortDescriptionAr: c.shortAr, descriptionAr: c.shortAr, description: describe(c), priceFils: AED(c.price), leadTimeHours: bento ? 24 : 48, bestSeller: Boolean(c.bestSeller),
          personalisation: { cake: { weight: bento ? "½ kg" : "1 kg", inches: bento ? 4 : 6, customisable: custom } },
          categories: { deleteMany: {}, create: cakeCats(c).map((s) => ({ categoryId: cat[s] })) },
        },
      });
      const files = c.images.map(([f]) => `${f}.jpg`);
      for (const im of existing.images) {
        const at = files.findIndex((f) => im.sourceUrl?.endsWith(`/${f}`));
        await db.productImage.update({ where: { id: im.id }, data: at < 0 ? { status: "rejected", isPrimary: false } : { sortOrder: at, isPrimary: at === 0, alt: `${c.name}, ${c.images[at][1]}` } });
      }
      continue;
    }
    const p = await db.product.create({
      data: {
        slug: c.slug, type: "cake", status: "active", source: "monarch", isSample: true, name: c.name, nameAr: c.nameAr, shortDescription: c.short, shortDescriptionAr: c.shortAr,
        description: describe(c),
        descriptionAr: c.shortAr, dietary: [], halal: "confirm",
        allergens: "Contains gluten, dairy, eggs and nuts. Made in a kitchen that handles all major allergens. (Sample, confirm with the cake studio.)",
        careInfo: "Keep refrigerated (2–5°C). Remove 20 minutes before serving. Best enjoyed within 48 hours.",
        priceFils: AED(c.price), priceIsPlaceholder: true, availability: "made_to_order", leadTimeHours: bento ? 24 : 48, sameDayEligible: false, emiratesServed: ["dubai", "sharjah", "ajman", "abu_dhabi"],
        personalisation: { cake: { weight: bento ? "½ kg" : "1 kg", inches: bento ? 4 : 6, customisable: custom } },
        suitableFor: ["birthday"], bestSeller: Boolean(c.bestSeller), sortOrder: i,
        categories: { create: cakeCats(c).map((s) => ({ categoryId: cat[s] })) },
        occasions: { create: c.occasions.filter((o) => occ[o]).map((o) => ({ occasionId: occ[o] })) },
      },
    });
    await addImages(db, p.id, c, "cakes-2026-12", "monarch/cakes");
  }
  for (const [i, f] of NEW_FLOWERS.entries()) {
    if (await db.product.findUnique({ where: { slug: f.slug } })) continue;
    const p = await db.product.create({
      data: {
        slug: f.slug, type: "flowers", status: "active", source: "monarch", isSample: true, name: f.name, nameAr: f.nameAr, shortDescription: f.short, shortDescriptionAr: f.shortAr, description: f.short, descriptionAr: f.shortAr, dietary: [],
        careInfo: "Keep cool and out of direct sun. Top up the water daily.",
        priceFils: AED(f.price), priceIsPlaceholder: true, availability: "made_to_order", leadTimeHours: 24, sameDayEligible: false, emiratesServed: ["dubai", "sharjah", "ajman", "abu_dhabi"], personalisation: { card: true, recipientName: true },
        suitableFor: ["birthday"], bestSeller: Boolean(f.bestSeller), sortOrder: i,
        categories: { create: ["flowers", f.category, "roses"].map((s) => ({ categoryId: cat[s] })) },
        occasions: { create: f.occasions.filter((o) => occ[o]).map((o) => ({ occasionId: occ[o] })) },
      },
    });
    await addImages(db, p.id, f, "flowers-2026-12", "monarch/flowers");
  }

  // Gift sets: the old ones are archived and replaced
  await db.product.updateMany({ where: { type: "bundle", slug: { notIn: GIFT_SETS.map((g) => g.slug) }, status: { not: "archived" } }, data: { status: "archived", bestSeller: false, featured: false } });
  for (const [i, g] of GIFT_SETS.entries()) {
    const existing = await db.product.findUnique({ where: { slug: g.slug }, include: { images: true } });
    if (existing) {
      // Re-process the photo if the file was replaced
      for (const im of existing.images.filter((x) => x.sourceUrl?.startsWith("assets/seed/gift-sets-2026-12/"))) {
        const buf = fs.readFileSync(path.join(process.cwd(), im.sourceUrl!));
        const r = await makeRenditions(buf, `monarch/gift-sets/${g.slug}`, { focus: "centre" });
        if (r.storageKey !== im.storageKey) await db.productImage.update({ where: { id: im.id }, data: { ...r, phash: await dHash(buf) } });
      }
      continue;
    }
    const p = await db.product.create({
      data: {
        slug: g.slug, type: "bundle", status: "active", source: "monarch", isSample: true, name: g.name, nameAr: g.nameAr, shortDescription: g.short, shortDescriptionAr: g.shortAr, description: g.short, descriptionAr: g.shortAr, dietary: [],
        whatsInside: g.inside.map((item) => ({ item })), halal: "confirm", allergens: "Chocolates contain milk and soy; may contain nuts and gluten. (Sample, confirm with the chocolatier.)",
        priceFils: AED(g.price), priceIsPlaceholder: true, availability: "made_to_order", leadTimeHours: 24, sameDayEligible: false, emiratesServed: ["dubai", "abu_dhabi", "sharjah", "ajman"], personalisation: { card: true, recipientName: true },
        suitableFor: ["birthday"], bestSeller: Boolean(g.bestSeller), featured: true, sortOrder: i,
        categories: { create: ["bundles", g.category].map((s) => ({ categoryId: cat[s] })) },
        occasions: { create: g.occasions.filter((o) => occ[o]).map((o) => ({ occasionId: occ[o] })) },
      },
    });
    await addImages(db, p.id, g, "gift-sets-2026-12", "monarch/gift-sets");
  }
  console.log(`cakes, flowers & gift sets ✓ (${retired.count} older products archived)`);
}
