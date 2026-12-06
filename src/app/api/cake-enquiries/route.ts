import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";
import path from "node:path";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, jsonError, zodError } from "@/lib/http";
import { computeCakeEstimate, designSummary, renderEnquiryCard, routeCakeMaker } from "@/lib/cake";
import { addonGroup } from "@/lib/cake-addons";
import { cakeSvg } from "@/lib/cake-visual";
import { formatAED } from "@/lib/money";
import { sendWhatsApp } from "@/lib/whatsapp";
import { esc, layout, rowsTable, sendEmail } from "@/lib/email";
import { notifyStaff } from "@/lib/notify";
import { siteUrl, waLink } from "@/lib/contact";
import { getSettings } from "@/lib/settings";
import { audit } from "@/lib/audit";

const schema = z.object({
  locale: z.enum(["en", "ar"]).default("en"),
  description: z.string().trim().max(3000).optional(),
  images: z.array(z.object({ key: z.string().startsWith("uploads/inspiration/").max(200), url: z.string().max(400) })).max(6).default([]),
  occasion: z.string().max(60).optional(),
  flavourSlug: z.string().max(60).nullish(),
  customFlavour: z.string().trim().max(200).nullish(),
  fillingSlug: z.string().max(60).nullish(),
  finishSlug: z.string().max(60).nullish(),
  sizeSlug: z.string().max(30),
  tiers: z.number().int().min(1).max(5),
  shape: z.string().max(40).optional(),
  colours: z.array(z.string().max(40)).max(20).default([]),
  theme: z.string().trim().max(200).optional(),
  messageOnCake: z.string().trim().max(60).optional(),
  addons: z.array(z.string().max(60)).max(30).default([]),
  topperText: z.string().trim().max(40).optional(),
  dietary: z.array(z.string().max(40)).max(10).default([]),
  allergenNotes: z.string().trim().max(500).optional(),
  fulfilment: z.enum(["delivery", "pickup"]),
  emirate: z.string().max(30).optional(),
  area: z.string().trim().max(120).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slotLabel: z.string().max(40).optional(),
  budget: z.string().max(40).optional(),
  customerType: z.enum(["personal", "company"]),
  companyName: z.string().trim().max(160).optional(),
  needsInvoice: z.boolean().default(false),
  customerName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(7).max(25),
  consentShare: z.literal(true),
});

export async function POST(req: NextRequest) {
  const g = guard(req, { key: "cake-enq", limit: 6 });
  if (g) return g;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const d = parsed.data;

  const est = await computeCakeEstimate(d);
  if (est.tooEarly) return jsonError(422, "date_too_early", { earliest: est.earliest });
  const startLabel = `From ${formatAED(est.startFils)}`;
  const isExtra = (a: { slug: string }) => ["toppers", "candles", "fruits"].includes(addonGroup(a.slug) ?? "");
  const toppers = est.addons.filter(isExtra).map((a) => a.name);
  const decor = est.addons.filter((a) => !isExtra(a)).map((a) => a.name);
  const flags = [
    d.customFlavour || !d.flavourSlug ? "Custom flavour" : "",
    d.allergenNotes || d.dietary.length ? "Allergen note" : "",
    d.customerType === "company" ? "Corporate" : "",
  ].filter(Boolean);
  const flavourName = d.customFlavour ? `Custom: ${d.customFlavour}` : est.flavour?.name ?? "—";
  const summary = await designSummary({
    description: d.description,
    occasion: d.occasion,
    flavour: flavourName,
    size: est.size.label,
    tiers: d.tiers,
    shape: d.shape,
    colours: d.colours,
    theme: d.theme,
    message: d.messageOnCake,
    addons: [...est.addons.map((a) => a.name), ...(d.topperText ? [`topper text “${d.topperText}”`] : [])],
    dietary: d.dietary,
    imageUrls: d.images.map((i) => i.url),
  });

  const yy = new Date().getUTCFullYear().toString().slice(2);
  const reference = `CK-${yy}-${crypto.randomInt(100000, 999999)}`;
  const maker = await routeCakeMaker(d.emirate, est.size.kg);
  const card = await renderEnquiryCard({
    kind: "cake",
    reference,
    customer: d.customerName + (d.companyName ? ` (${d.companyName})` : ""),
    contact: `${d.phone} · ${d.email}`,
    requested: `${d.date}${d.slotLabel ? ` ${d.slotLabel}` : ""} · ${d.fulfilment === "pickup" ? "Pickup" : `${d.area ?? ""}, ${(d.emirate ?? "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}`}`,
    rows: [
      ["Occasion", d.occasion ?? "—"],
      ["Flavour", flavourName],
      ["Filling / finish", `${est.filling?.name ?? "—"} / ${est.finish?.name ?? "—"}`],
      ["Size", `${est.size.label}${d.tiers > 1 ? ` · ${d.tiers} tiers` : ""} · serves ${est.size.servings}`],
      ["Shape · colours", `${d.shape ?? "Round"} · ${d.colours.join(", ") || "—"}`],
      ["Message", d.messageOnCake || "—"],
      ["Décor", decor.join(", ") || "—"],
      ["Topper/candle/fruit", [...toppers, d.topperText ? `“${d.topperText}”` : ""].filter(Boolean).join(", ") || "—"],
      ["Dietary", [...d.dietary, d.allergenNotes].filter(Boolean).join(" · ") || "—"],
    ],
    estimate: startLabel,
    estimateHeading: "STARTING PRICE (BEFORE DESIGN CHARGES)",
    footer: "Starting price only — design and extra requirements are confirmed by our baker on WhatsApp within 2 days.",
    visualSvg: cakeSvg({ tiers: d.tiers, shape: d.shape, colours: d.colours, finishSlug: d.finishSlug, flavourSlug: d.flavourSlug, addons: d.addons, message: d.messageOnCake, topperText: d.topperText }, { background: "#F7F2E8" }),
    summary,
    flags,
    imageFiles: process.env.STORAGE_DRIVER === "s3" ? [] : d.images.map((i) => path.join(process.cwd(), "public/media", i.key)),
  });

  const enquiry = await db.cakeEnquiry.create({
    data: {
      reference,
      publicToken: crypto.randomBytes(18).toString("base64url"),
      customerName: d.customerName,
      email: d.email,
      phone: d.phone,
      customerType: d.customerType,
      companyName: d.companyName,
      needsInvoice: d.needsInvoice,
      description: d.description,
      occasion: d.occasion,
      flavourSlug: d.flavourSlug,
      customFlavour: d.customFlavour,
      fillingSlug: d.fillingSlug,
      finishSlug: d.finishSlug,
      sizeSlug: d.sizeSlug,
      tiers: d.tiers,
      shape: d.shape,
      colours: d.colours,
      theme: [d.theme, d.topperText ? `Topper text: ${d.topperText}` : ""].filter(Boolean).join(" · ") || undefined,
      messageOnCake: d.messageOnCake,
      addons: d.addons,
      dietary: d.dietary,
      allergenNotes: d.allergenNotes,
      fulfilment: d.fulfilment,
      emirate: d.emirate,
      area: d.area,
      date: new Date(`${d.date}T00:00:00Z`),
      slotLabel: d.slotLabel,
      budget: d.budget,
      estimateMinFils: est.startFils,
      estimateMaxFils: est.startFils,
      designSummary: summary,
      flags,
      consentShare: true,
      makerId: maker?.id,
      images: { create: d.images.map((i) => ({ storageKey: i.key, url: i.url })) },
      notes: { create: { author: "system", body: `Card: ${card.url}` } },
    },
  });
  await audit(d.email, "cake_enquiry_created", "CakeEnquiry", enquiry.id, { reference });

  // → Cake maker's WhatsApp (card image + summary + chat-with-customer link)
  const absCard = card.url.startsWith("http") ? card.url : `${siteUrl()}${card.url}`;
  const custDigits = d.phone.replace(/[^\d]/g, "");
  const waBody = `🎂 New cake enquiry ${reference}\n${d.customerName}${d.companyName ? ` (${d.companyName})` : ""}\n${est.size.label} · ${flavourName} · ${d.date}\nStarting price ${startLabel} (design charges to confirm)\n${flags.length ? `Flags: ${flags.join(", ")}\n` : ""}\n${summary.slice(0, 600)}\n\nChat with customer: ${waLink(custDigits, `Hello ${d.customerName}, this is Monàra's cake studio about your enquiry ${reference}.`)}`;
  const wa = maker ? await sendWhatsApp({ to: maker.whatsapp, kind: "cake_enquiry", refType: "CakeEnquiry", refId: enquiry.id, body: waBody, mediaUrl: absCard, mediaType: "image" }) : null;

  const s = await getSettings();
  const confirmUrl = `${siteUrl()}${d.locale === "ar" ? "/ar" : ""}/custom-cake/${enquiry.publicToken}`;
  const cardHtml = `<p><img src="${esc(absCard)}" alt="Cake enquiry card ${esc(reference)}" width="520" style="max-width:100%;border-radius:10px;border:1px solid #E6DAC2"></p>`;
  await sendEmail({
    to: d.email,
    subject: `Your cake enquiry ${reference}`,
    html: layout({
      title: "We've received your cake enquiry",
      body: `<p>Dear ${esc(d.customerName)}, thank you. Our baker will confirm on WhatsApp within 2 days whether your cake can be made as described, along with the final design, price and date. Your starting price is ${esc(startLabel)}; design and any additional requirements are added on top. Nothing is charged until you approve.</p>${cardHtml}`,
      cta: { label: "View your enquiry", href: confirmUrl },
    }),
  });
  await notifyStaff(`Cake enquiry ${reference} — ${d.customerName}`, [
    ["Starting price", startLabel],
    ["Date", d.date],
    ["Maker", maker?.name ?? "unassigned"],
    ["WhatsApp to maker", wa?.ok ? "sent" : "NOT sent (API unavailable) — card emailed; please forward"],
    ["Flags", flags.join(", ")],
  ], cardHtml);
  if (maker?.email) await sendEmail({ to: maker.email, subject: `Cake enquiry ${reference}`, html: layout({ title: `Cake enquiry ${reference}`, body: cardHtml + rowsTable([["Summary", summary]]) }) });

  return NextResponse.json({
    reference,
    token: enquiry.publicToken,
    whatsappDelivered: Boolean(wa?.ok),
    makerChat: waLink(
      maker?.whatsapp ?? s.contact.whatsapp,
      [
        `Hello Monàra cake studio, I've just sent custom cake enquiry ${reference}.`,
        ``,
        `Occasion: ${d.occasion ?? "—"}`,
        `Cake: ${est.size.label}${d.tiers > 1 ? `, ${d.tiers} tiers` : ""}, ${d.shape ?? "Round"} · ${flavourName}`,
        `Colours: ${d.colours.join(", ") || "—"}`,
        decor.length ? `Décor: ${decor.join(", ")}` : "",
        toppers.length || d.topperText ? `Toppers, candles & fruit: ${[...toppers, d.topperText ? `“${d.topperText}”` : ""].filter(Boolean).join(", ")}` : "",
        d.messageOnCake ? `Writing: “${d.messageOnCake}”` : "",
        d.dietary.length || d.allergenNotes ? `Dietary: ${[...d.dietary, d.allergenNotes].filter(Boolean).join(", ")}` : "",
        `${d.fulfilment === "pickup" ? "Pickup from studio" : `Delivery to ${d.area ?? ""}, ${(d.emirate ?? "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}`} · ${d.date}${d.slotLabel ? ` ${d.slotLabel}` : ""}`,
        `Starting price: ${startLabel}`,
        ``,
        `Enquiry card: ${absCard}`,
      ]
        .filter((l, k, arr) => l !== "" || arr[k - 1] !== "")
        .join("\n"),
    ),
  });
}
