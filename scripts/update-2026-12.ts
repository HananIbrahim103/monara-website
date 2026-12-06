/** One-off update of an existing database: brand name in stored text, contact numbers, new cakes & flowers, renamed categories, baker's WhatsApp number. Safe to re-run. */
import { PrismaClient } from "@prisma/client";
import { LOCAL_DATABASE_URL } from "./local-db";
import sharp from "sharp";
import { makeRenditions } from "../src/lib/images/process";
import { DEFAULT_SETTINGS } from "../src/lib/settings";
import { WORDMARK } from "../src/components/brand/wordmark-paths";
import { seedCatalogue } from "../prisma/seed-catalogue";

const db = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL ?? LOCAL_DATABASE_URL } } });

async function main() {
  await seedCatalogue(db);

  // Brand name in stored text (databases seeded before the rename to Monàra)
  const text: Record<string, string[]> = {
    Product: ["name", "nameAr", "shortDescription", "shortDescriptionAr", "description", "descriptionAr", "seoTitle", "seoDescription"],
    ProductImage: ["alt", "altAr"],
    Category: ["nameAr", "description", "descriptionAr"],
    Collection: ["description", "descriptionAr"],
    Faq: ["question", "questionAr", "answer", "answerAr"],
    Policy: ["body", "bodyAr"],
    Banner: ["subtitle", "subtitleAr"],
  };
  for (const [table, cols] of Object.entries(text))
    for (const c of cols) await db.$executeRawUnsafe(`UPDATE "${table}" SET "${c}" = replace(replace(replace("${c}", 'MONARCH', 'MONÀRA'), 'Monarch', 'Monàra'), 'مونارك', 'مونارا') WHERE "${c}" ~ 'MONARCH|Monarch|مونارك'`);

  // Contact numbers: only if still the old placeholder
  const contact = (await db.setting.findUnique({ where: { key: "contact" } }))?.value as { whatsapp?: string } | undefined;
  if (contact?.whatsapp === "971500000000") await db.setting.update({ where: { key: "contact" }, data: { value: DEFAULT_SETTINGS.contact as never } });
  const business = (await db.setting.findUnique({ where: { key: "business" } }))?.value as { legalName?: string } | undefined;
  if (business?.legalName?.includes("Monarch")) await db.setting.update({ where: { key: "business" }, data: { value: DEFAULT_SETTINGS.business as never } });
  await db.cakeAddon.updateMany({ where: { name: "Personalised topper" }, data: { active: false } }); // replaced by the topper catalogue

  // Message-card artwork with the current wordmark
  const card = await db.product.findUnique({ where: { slug: "personalised-message-card" }, include: { images: true } });
  const old = card?.images.find((i) => i.source === "generated" && i.alt !== "Monàra personalised message card");
  if (old) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500"><rect width="1200" height="1500" fill="#E6DAC2"/><g transform="rotate(-4 600 760)"><rect x="230" y="260" width="740" height="980" rx="10" fill="#FBF6EA" stroke="#C2A676" stroke-width="2"/><rect x="262" y="292" width="676" height="916" rx="4" fill="none" stroke="#C2A676" stroke-opacity=".6"/><g transform="translate(${600 - (WORDMARK.width * 0.5) / 2} 380) scale(0.5)" fill="#4A1626"><path d="${WORDMARK.main}"/><path d="${WORDMARK.sub}"/></g><g fill="#5F5450" opacity=".55"><rect x="360" y="660" width="480" height="10" rx="5"/><rect x="390" y="710" width="420" height="10" rx="5"/><rect x="420" y="760" width="360" height="10" rx="5"/></g></g></svg>`;
    const r = await makeRenditions(await sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toBuffer(), "monarch/addons/card", { focus: "centre" });
    await db.productImage.update({ where: { id: old.id }, data: { ...r, alt: "Monàra personalised message card" } });
  }
  const makers = await db.cakeMaker.updateMany({ where: { active: true }, data: { whatsapp: "971543639718" } });
  console.log(`baker WhatsApp set on ${makers.count} record(s)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
