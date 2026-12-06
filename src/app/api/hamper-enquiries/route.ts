import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";
import path from "node:path";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, zodError } from "@/lib/http";
import { estimateHamper } from "@/lib/pricing";
import { renderEnquiryCard } from "@/lib/cake";
import { sendWhatsApp } from "@/lib/whatsapp";
import { esc, layout, sendEmail } from "@/lib/email";
import { notifyStaff } from "@/lib/notify";
import { getSettings } from "@/lib/settings";
import { siteUrl, waLink } from "@/lib/contact";
import { formatAED } from "@/lib/money";

const schema = z.object({
  locale: z.enum(["en", "ar"]).default("en"),
  customerType: z.enum(["personal", "company"]),
  customerName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(7).max(25),
  companyName: z.string().trim().max(160).optional(),
  occasion: z.string().max(80).optional(),
  recipientType: z.string().max(80).optional(),
  quantity: z.number().int().min(1).max(100000),
  budgetPerHamper: z.number().int().min(50).max(100000).optional(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  cities: z.array(z.string().max(30)).max(8).default([]),
  baseStyle: z.string().max(60).optional(),
  contents: z.array(z.string().max(40)).max(12).default([]),
  dietary: z.array(z.string().max(40)).max(8).default([]),
  allergens: z.string().trim().max(300).optional(),
  theme: z.string().trim().max(200).optional(),
  branding: z.array(z.string().max(40)).max(8).default([]),
  message: z.string().trim().max(300).optional(),
  brief: z.string().trim().max(3000).optional(),
  images: z.array(z.object({ key: z.string().startsWith("uploads/").max(200), url: z.string().max(400) })).max(6).default([]),
  consent: z.literal(true),
});

export async function POST(req: NextRequest) {
  const g = guard(req, { key: "hamper-enq", limit: 6 });
  if (g) return g;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const d = parsed.data;
  const est = estimateHamper(d.budgetPerHamper ? d.budgetPerHamper * 100 : null, d.quantity, d.branding.length);
  const yy = new Date().getUTCFullYear().toString().slice(2);
  const reference = `HM-${yy}-${crypto.randomInt(100000, 999999)}`;
  const items = d.contents.length ? d.contents.join(", ") : "Curated by our team";
  const summary = `${d.baseStyle ?? "Signature"} hamper${d.quantity > 1 ? ` × ${d.quantity}` : ""} for ${d.recipientType ?? "recipient"}${d.occasion ? ` (${d.occasion})` : ""}. Contents: ${items}.${d.theme ? ` Theme: ${d.theme}.` : ""}${d.branding.length ? ` Branding: ${d.branding.join(", ")}.` : ""}${d.brief ? ` Brief: “${d.brief.slice(0, 400)}”` : ""}`;
  const flags = [d.customerType === "company" ? "Corporate" : "", d.quantity >= 25 ? "Bulk" : "", d.dietary.length ? "Dietary" : "", d.branding.length ? "Branding" : ""].filter(Boolean);

  const card = await renderEnquiryCard({
    kind: "hamper",
    reference,
    customer: d.customerName + (d.companyName ? ` (${d.companyName})` : ""),
    contact: `${d.phone} · ${d.email}`,
    requested: `${d.deliveryDate || "date to agree"} · ${d.cities.join(", ") || "UAE"}`,
    rows: [
      ["Occasion", d.occasion ?? "—"],
      ["Quantity", String(d.quantity)],
      ["Budget / hamper", d.budgetPerHamper ? formatAED(d.budgetPerHamper * 100) : "—"],
      ["Style", d.baseStyle ?? "—"],
      ["Contents", items],
      ["Dietary", [...d.dietary, d.allergens ? `Allergens: ${d.allergens}` : ""].filter(Boolean).join(", ") || "—"],
      ["Branding", d.branding.join(", ") || "—"],
      ["Card message", d.message || "—"],
    ],
    estimate: d.budgetPerHamper ? `${formatAED(d.budgetPerHamper * 100)} each` : "To be advised",
    estimateHeading: "CUSTOMER BUDGET",
    summary,
    flags,
    imageFiles: process.env.STORAGE_DRIVER === "s3" ? [] : d.images.map((i) => path.join(process.cwd(), "public/media", i.key)),
  });

  // Corporate enquiries flow into the corporate quote system
  const quote =
    d.customerType === "company"
      ? await db.quote.create({
          data: {
            reference: `QT-${yy}-${crypto.randomInt(100000, 999999)}`,
            companyName: d.companyName ?? d.customerName,
            contactName: d.customerName,
            email: d.email,
            phone: d.phone,
            budgetPerGift: d.budgetPerHamper ? String(d.budgetPerHamper) : null,
            quantity: d.quantity,
            occasion: d.occasion,
            deliveryDate: d.deliveryDate ? new Date(`${d.deliveryDate}T00:00:00Z`) : null,
            cities: d.cities,
            brandingNeeds: d.branding,
            dietaryNeeds: [...d.dietary, d.allergens ? `Allergens: ${d.allergens}` : ""].filter(Boolean).join(", "),
            notes: `From custom hamper enquiry ${reference}\n${summary}`,
            source: "hamper_enquiry",
            totalFils: est?.totalMaxFils,
          },
        })
      : null;

  const enquiry = await db.hamperEnquiry.create({
    data: {
      reference,
      publicToken: crypto.randomBytes(18).toString("base64url"),
      customerType: d.customerType,
      customerName: d.customerName,
      email: d.email,
      phone: d.phone,
      companyName: d.companyName,
      occasion: d.occasion,
      recipientType: d.recipientType,
      quantity: d.quantity,
      budgetPerHamperFils: d.budgetPerHamper ? d.budgetPerHamper * 100 : null,
      deliveryDate: d.deliveryDate ? new Date(`${d.deliveryDate}T00:00:00Z`) : null,
      cities: d.cities,
      baseStyle: d.baseStyle,
      contents: d.contents,
      dietary: d.allergens ? [...d.dietary, `Allergens: ${d.allergens}`] : d.dietary,
      theme: d.theme,
      branding: d.branding,
      message: d.message,
      brief: d.brief,
      imageKeys: [...d.images.map((i) => i.key), card.key],
      estimateMinFils: est?.unitMinFils,
      estimateMaxFils: est?.unitMaxFils,
      quoteId: quote?.id,
    },
  });

  const s = await getSettings();
  const absCard = card.url.startsWith("http") ? card.url : `${siteUrl()}${card.url}`;
  const wa = await sendWhatsApp({
    to: s.contact.whatsappCorporate,
    kind: "hamper_enquiry",
    refType: "HamperEnquiry",
    refId: enquiry.id,
    mediaUrl: absCard,
    mediaType: "image",
    body: `🎁 Hamper enquiry ${reference}${quote ? ` (quote ${quote.reference})` : ""}\n${d.customerName}${d.companyName ? ` · ${d.companyName}` : ""}\n${d.quantity} × ${d.budgetPerHamper ? `AED ${d.budgetPerHamper}` : "budget TBC"}\n${summary.slice(0, 500)}\nChat with customer: ${waLink(d.phone, `Hello ${d.customerName}, this is Monàra about your hamper enquiry ${reference}.`)}`,
  });
  const cardHtml = `<p><img src="${esc(absCard)}" alt="Hamper enquiry card" width="520" style="max-width:100%;border-radius:10px"></p>`;
  await sendEmail({ to: d.email, subject: `Your hamper enquiry ${reference}`, html: layout({ title: "We're curating your hamper", body: `<p>Dear ${esc(d.customerName)}, thank you. Our gifting team will reply ${esc(s.features.enquiryResponseTime)} with a curated proposal within your budget.</p>${cardHtml}` }) });
  await notifyStaff(`Hamper enquiry ${reference}${quote ? ` → quote ${quote.reference}` : ""}`, [["WhatsApp to team", wa.ok ? "sent" : "logged (API not configured)"], ["Flags", flags.join(", ")]], cardHtml);

  const teamChat = waLink(
    s.contact.whatsappCorporate,
    `Hello Monàra, I've just sent bespoke hamper enquiry ${reference}.\n${d.quantity} × ${d.budgetPerHamper ? `AED ${d.budgetPerHamper}` : "budget TBC"} · ${d.baseStyle ?? ""}\nContents: ${items}\n${d.deliveryDate ? `Date: ${d.deliveryDate}\n` : ""}Enquiry card: ${absCard}`,
  );
  return NextResponse.json({ reference, cardUrl: card.url, quoteReference: quote?.reference ?? null, teamChat });
}
