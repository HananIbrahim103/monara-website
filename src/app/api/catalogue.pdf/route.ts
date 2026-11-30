import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const PLUM = rgb(0.29, 0.086, 0.149);
const OLIVE = rgb(0.333, 0.388, 0.251);
const CREAM = rgb(0.945, 0.906, 0.776);
const INK = rgb(0.17, 0.13, 0.125);
const BRASS = rgb(0.54, 0.416, 0.227);

async function imageBytes(url: string | null) {
  if (!url) return null;
  try {
    const buf = url.startsWith("/") ? await fs.readFile(path.join(process.cwd(), "public", url)) : Buffer.from(await (await fetch(url)).arrayBuffer());
    return await sharp(buf).resize(300, 375, { fit: "cover" }).jpeg({ quality: 78 }).toBuffer();
  } catch {
    return null;
  }
}

/** Corporate catalogue generated from live catalogue data (an uploaded PDF can replace it via CATALOGUE_PDF_URL). */
export async function GET() {
  if (process.env.CATALOGUE_PDF_URL) return Response.redirect(process.env.CATALOGUE_PDF_URL, 302);
  const s = await getSettings();
  const products = await db.product.findMany({
    where: { status: "active", audience: { in: ["corporate", "both"] }, type: { in: ["hamper", "bundle"] } },
    include: { images: { where: { status: "approved", isPrimary: true }, take: 1 } },
    orderBy: [{ featured: "desc" }, { priceFils: "asc" }],
    take: 24,
  });
  const pdf = await PDFDocument.create();
  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const W = 595,
    H = 842;

  const cover = pdf.addPage([W, H]);
  cover.drawRectangle({ x: 0, y: 0, width: W, height: H, color: OLIVE });
  const logoSvg = await fs.readFile(path.join(process.cwd(), "public/brand/monarch-wordmark-cream.svg"));
  const logo = await pdf.embedPng(await sharp(logoSvg).resize({ width: 900 }).png().toBuffer());
  const lw = 360;
  cover.drawImage(logo, { x: (W - lw) / 2, y: H / 2 + 40, width: lw, height: (lw * logo.height) / logo.width });
  const title = "Corporate Gifting Catalogue";
  cover.drawText(title, { x: (W - serif.widthOfTextAtSize(title, 26)) / 2, y: H / 2 - 20, size: 26, font: serif, color: CREAM });
  const sub = `${s.contact.serviceArea}  ·  ${new Date().getFullYear()}`;
  cover.drawText(sub, { x: (W - sans.widthOfTextAtSize(sub, 10)) / 2, y: H / 2 - 48, size: 10, font: sans, color: CREAM });
  const note = "Prices in AED, VAT inclusive. Volume pricing & branding on request. Sample catalogue — prices to be confirmed.";
  cover.drawText(note, { x: (W - sans.widthOfTextAtSize(note, 8)) / 2, y: 60, size: 8, font: sans, color: CREAM });

  let page = pdf.addPage([W, H]);
  let y = H - 70;
  const header = (p: typeof page) => {
    p.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(0.969, 0.949, 0.91) });
    p.drawText("MONARCH  ·  Corporate collection", { x: 48, y: H - 40, size: 9, font: sans, color: BRASS });
    p.drawLine({ start: { x: 48, y: H - 50 }, end: { x: W - 48, y: H - 50 }, thickness: 0.5, color: BRASS });
  };
  header(page);
  for (const p of products) {
    if (y < 190) {
      page = pdf.addPage([W, H]);
      header(page);
      y = H - 70;
    }
    const img = await imageBytes(p.images[0]?.url4x5 ?? null);
    if (img) {
      const j = await pdf.embedJpg(img);
      page.drawImage(j, { x: 48, y: y - 130, width: 104, height: 130 });
    }
    page.drawText(p.name, { x: 170, y: y - 22, size: 17, font: serif, color: PLUM });
    page.drawText(`${formatAED(p.priceFils)}${p.priceIsPlaceholder ? "  (sample price)" : ""}`, { x: 170, y: y - 42, size: 10, font: sans, color: INK });
    const desc = (p.shortDescription ?? "").replace(/[^\x20-\x7E]/g, "");
    const words = desc.split(" ");
    let line = "",
      ly = y - 62;
    for (const w of words) {
      if (sans.widthOfTextAtSize(line + w, 9) > 360) {
        page.drawText(line, { x: 170, y: ly, size: 9, font: sans, color: INK });
        ly -= 13;
        line = "";
      }
      line += w + " ";
    }
    page.drawText(line, { x: 170, y: ly, size: 9, font: sans, color: INK });
    if (p.minCorporateQty) page.drawText(`Corporate minimum ${p.minCorporateQty} · lead time ${p.leadTimeHours}h`, { x: 170, y: ly - 18, size: 8, font: sans, color: BRASS });
    y -= 150;
  }
  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="monarch-corporate-catalogue.pdf"', "Cache-Control": "public, max-age=3600" } });
}
