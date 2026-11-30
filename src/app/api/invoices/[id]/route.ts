import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatAED, vatFromInclusive } from "@/lib/money";

const PLUM = rgb(0.29, 0.086, 0.149);
const INK = rgb(0.17, 0.13, 0.125);
const MUTED = rgb(0.37, 0.33, 0.31);

/**
 * Quotation / proforma / tax invoice PDF for an order (staff, or the customer via ?token=).
 * TRN/company details come from Settings → business (placeholders until configured).
 * No tax advice is given; VAT rate is configurable.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kind = (req.nextUrl.searchParams.get("kind") ?? "tax") as "quotation" | "proforma" | "tax";
  const token = req.nextUrl.searchParams.get("token");
  const user = await currentUser();
  const o = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!o) return new Response("Not found", { status: 404 });
  if (!(user && ["admin", "staff"].includes(user.role)) && token !== o.publicToken) return new Response("Forbidden", { status: 403 });
  if (kind === "tax" && o.status === "pending_payment") return new Response("Tax invoice is issued after payment", { status: 409 });

  const s = await getSettings();
  const prefix = { quotation: "QUO", proforma: "PRO", tax: "INV" }[kind];
  let inv = await db.invoice.findFirst({ where: { orderId: o.id, kind } });
  if (!inv) {
    const n = (await db.invoice.count({ where: { kind } })) + 1;
    inv = await db.invoice.create({ data: { orderId: o.id, kind, number: `${prefix}-${new Date().getUTCFullYear()}-${String(n).padStart(5, "0")}`, totalFils: o.totalFils, vatFils: o.vatFils } });
  }

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const t = (txt: string, x: number, y: number, size = 10, font = sans, color = INK) => page.drawText(txt.replace(/[^\x20-\x7E]/g, ""), { x, y, size, font, color });

  t("MONARCH", 48, 780, 26, serif, PLUM);
  t("LUXURY BOUTIQUE", 50, 766, 7, sans, MUTED);
  const title = { quotation: "QUOTATION", proforma: "PROFORMA INVOICE", tax: "TAX INVOICE" }[kind];
  t(title, 595 - 48 - bold.widthOfTextAtSize(title, 14), 780, 14, bold, PLUM);
  t(`No. ${inv.number}`, 400, 762, 9);
  t(`Date ${inv.issuedAt.toISOString().slice(0, 10)}`, 400, 750, 9);
  t(`Order ${o.number}`, 400, 738, 9);

  t(s.business.legalName, 48, 720, 9, bold);
  t(s.business.address, 48, 708, 9);
  t(`TRN: ${s.business.trn}`, 48, 696, 9);

  const billing = (o.billing ?? {}) as { company?: string; trn?: string; name?: string };
  t("Bill to", 48, 664, 8, sans, MUTED);
  t(billing.company ?? o.customerName, 48, 652, 10, bold);
  if (billing.company) t(`Attn: ${o.customerName}`, 48, 640, 9);
  t(o.email, 48, 628, 9);
  if (billing.trn) t(`Customer TRN: ${billing.trn}`, 48, 616, 9);
  if (o.poNumber) t(`PO: ${o.poNumber}`, 300, 652, 9, bold);

  let y = 580;
  page.drawLine({ start: { x: 48, y: y + 14 }, end: { x: 547, y: y + 14 }, thickness: 0.5, color: MUTED });
  t("Description", 48, y, 8, bold);
  t("Qty", 330, y, 8, bold);
  t("Unit (incl. VAT)", 380, y, 8, bold);
  t("Amount", 490, y, 8, bold);
  y -= 18;
  for (const i of o.items) {
    t(`${i.name}${i.variantName ? ` - ${i.variantName}` : ""}`.slice(0, 55), 48, y, 9);
    t(String(i.qty), 330, y, 9);
    t(formatAED(i.unitFils, "en", { decimals: true }), 380, y, 9);
    t(formatAED(i.unitFils * i.qty, "en", { decimals: true }), 490, y, 9);
    y -= 16;
  }
  if (o.deliveryFils) {
    t("Delivery", 48, y, 9);
    t(formatAED(o.deliveryFils, "en", { decimals: true }), 490, y, 9);
    y -= 16;
  }
  page.drawLine({ start: { x: 330, y: y + 6 }, end: { x: 547, y: y + 6 }, thickness: 0.5, color: MUTED });
  const vat = vatFromInclusive(o.totalFils, s.business.vatRate);
  y -= 10;
  t("Total excl. VAT", 380, y, 9);
  t(formatAED(o.totalFils - vat, "en", { decimals: true }), 490, y, 9);
  y -= 14;
  t(`VAT ${(s.business.vatRate * 100).toFixed(0)}%`, 380, y, 9);
  t(formatAED(vat, "en", { decimals: true }), 490, y, 9);
  y -= 16;
  t("Total (AED)", 380, y, 10, bold);
  t(formatAED(o.totalFils, "en", { decimals: true }), 490, y, 10, bold);

  if (kind !== "tax") {
    t("Payment by bank transfer:", 48, 160, 9, bold);
    t(s.business.bankDetails, 48, 146, 9);
  }
  t("Please confirm VAT treatment with your finance or tax adviser.", 48, 90, 8, sans, MUTED);
  if (s.business.isPlaceholder) t("SAMPLE DOCUMENT - business details are placeholders.", 48, 76, 8, bold, PLUM);

  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${inv.number}.pdf"` } });
}
