import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, jsonError, zodError } from "@/lib/http";
import { storeUpload, UploadError } from "@/lib/uploads";
import { esc, layout, rowsTable, sendEmail } from "@/lib/email";
import { notifyStaff } from "@/lib/notify";
import { getSettings } from "@/lib/settings";
import { audit } from "@/lib/audit";

const schema = z.object({
  companyName: z.string().trim().min(2).max(160),
  contactName: z.string().trim().min(2).max(120),
  role: z.string().trim().max(120).optional(),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(7).max(30),
  budgetPerGift: z.string().trim().max(40).optional(),
  quantity: z.coerce.number().int().min(1).max(100000).optional(),
  occasion: z.string().trim().max(120).optional(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  cities: z.array(z.string().max(40)).max(10).default([]),
  brandingNeeds: z.array(z.string().max(60)).max(10).default([]),
  dietaryNeeds: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(4000).optional(),
  product: z.string().max(120).optional(),
  source: z.enum(["quote_form", "sample_request", "campaign_planner"]).default("quote_form"),
  consent: z.literal("on"),
});

async function nextRef() {
  const yy = new Date().getUTCFullYear().toString().slice(2);
  return `QT-${yy}-${crypto.randomInt(1000, 9999)}${crypto.randomInt(10, 99)}`;
}

export async function POST(req: NextRequest) {
  const g = guard(req, { key: "quotes", limit: 5 });
  if (g) return g;
  const fd = await req.formData().catch(() => null);
  if (!fd) return jsonError(400, "bad_request");
  if (fd.get("company_website")) return NextResponse.json({ ok: true, reference: "QT-0" });
  const parsed = schema.safeParse({
    ...Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")),
    cities: fd.getAll("cities").map(String),
    brandingNeeds: fd.getAll("brandingNeeds").map(String),
  });
  if (!parsed.success) return zodError(parsed.error);
  const d = parsed.data;

  let logoKey: string | undefined;
  const logo = fd.get("logo");
  if (logo instanceof File && logo.size > 0) {
    try {
      logoKey = (await storeUpload(logo, "logos", { allowPdf: true })).key;
    } catch (e) {
      return jsonError(422, e instanceof UploadError ? e.message : "upload_failed");
    }
  }

  const quote = await db.quote.create({
    data: {
      reference: await nextRef(),
      companyName: d.companyName,
      contactName: d.contactName,
      role: d.role,
      email: d.email,
      phone: d.phone,
      budgetPerGift: d.budgetPerGift,
      quantity: d.quantity,
      occasion: d.occasion,
      deliveryDate: d.deliveryDate ? new Date(`${d.deliveryDate}T00:00:00Z`) : null,
      cities: d.cities,
      brandingNeeds: d.brandingNeeds,
      logoKey,
      dietaryNeeds: d.dietaryNeeds,
      notes: [d.product ? `Product of interest: ${d.product}` : "", d.notes ?? ""].filter(Boolean).join("\n"),
      source: d.source,
    },
  });
  await audit(d.email, "quote_created", "Quote", quote.id, { reference: quote.reference });

  const s = await getSettings();
  const rows: [string, unknown][] = [
    ["Reference", quote.reference],
    ["Company", d.companyName],
    ["Contact", `${d.contactName}${d.role ? `, ${d.role}` : ""}`],
    ["Email / phone", `${d.email} · ${d.phone}`],
    ["Budget per gift", d.budgetPerGift],
    ["Quantity", d.quantity],
    ["Occasion", d.occasion],
    ["Delivery date", d.deliveryDate],
    ["Cities", d.cities.join(", ")],
    ["Branding", d.brandingNeeds.join(", ")],
    ["Logo", logoKey ? "uploaded" : "—"],
    ["Dietary", d.dietaryNeeds],
    ["Notes", quote.notes],
  ];
  await notifyStaff(`Corporate quote request ${quote.reference} — ${d.companyName}`, rows);
  await sendEmail({
    to: d.email,
    subject: `We've received your request ${quote.reference}`,
    replyTo: s.contact.emailCorporate,
    html: layout({
      title: "Thank you — we're on it",
      preheader: `Reference ${quote.reference}`,
      body: `<p>Dear ${esc(d.contactName)},</p><p>Thank you for considering Monarch. Our corporate desk will reply ${esc(s.features.enquiryResponseTime)} with curated ideas, pricing and timelines.</p>${rowsTable(rows.slice(0, 10))}<p>Prefer to talk sooner? Reply to this email or message us on WhatsApp.</p>`,
    }),
  });
  return NextResponse.json({ ok: true, reference: quote.reference });
}
