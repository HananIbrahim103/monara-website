"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type ImageStatus, type OrderStatus, type ProductStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { applyPublishRule, runPartnerSync } from "@/lib/partner/sync";
import { saveSetting, type AllSettings } from "@/lib/settings";
import { sendWhatsApp } from "@/lib/whatsapp";
import { stripe } from "@/lib/payments";
import { siteUrl, waLink } from "@/lib/contact";
import { layout, sendEmail } from "@/lib/email";
import { formatAED } from "@/lib/money";

// ───────── Images ─────────
export async function setImageStatus(ids: string[], status: ImageStatus) {
  const u = await requireRole();
  const imgs = await db.productImage.findMany({ where: { id: { in: ids } }, select: { productId: true } });
  await db.productImage.updateMany({ where: { id: { in: ids } }, data: { status, reviewedBy: u.email, reviewedAt: new Date() } });
  if (status !== "approved") await db.productImage.updateMany({ where: { id: { in: ids } }, data: { isPrimary: false } });
  for (const pid of new Set(imgs.map((i) => i.productId))) await applyPublishRule(pid);
  await audit(u.email, `image_${status}`, "ProductImage", ids.join(","), { count: ids.length }, u.id);
  revalidatePath("/admin/images");
}

export async function setPrimaryImage(id: string) {
  const u = await requireRole();
  const img = await db.productImage.findUniqueOrThrow({ where: { id } });
  await db.$transaction([
    db.productImage.updateMany({ where: { productId: img.productId }, data: { isPrimary: false } }),
    db.productImage.update({ where: { id }, data: { isPrimary: true, status: "approved", reviewedBy: u.email, reviewedAt: new Date() } }),
  ]);
  await applyPublishRule(img.productId);
  await audit(u.email, "image_primary", "ProductImage", id, null, u.id);
  revalidatePath("/admin/images");
}

export async function moveImage(id: string, dir: -1 | 1) {
  await requireRole();
  const img = await db.productImage.findUniqueOrThrow({ where: { id } });
  const siblings = await db.productImage.findMany({ where: { productId: img.productId }, orderBy: { sortOrder: "asc" } });
  const i = siblings.findIndex((s) => s.id === id);
  const j = i + dir;
  if (j < 0 || j >= siblings.length) return;
  [siblings[i], siblings[j]] = [siblings[j], siblings[i]];
  await db.$transaction(siblings.map((s, k) => db.productImage.update({ where: { id: s.id }, data: { sortOrder: k } })));
  revalidatePath("/admin/images");
}

// ───────── Products ─────────
export async function updateProduct(id: string, fd: FormData) {
  const u = await requireRole();
  const num = (k: string) => (fd.get(k) === "" || fd.get(k) == null ? undefined : Number(fd.get(k)));
  const data = {
    name: String(fd.get("name")),
    nameAr: String(fd.get("nameAr") || "") || null,
    shortDescription: String(fd.get("shortDescription") || "") || null,
    shortDescriptionAr: String(fd.get("shortDescriptionAr") || "") || null,
    priceFils: Math.round((num("priceAed") ?? 0) * 100),
    priceIsPlaceholder: fd.get("priceIsPlaceholder") === "on",
    status: String(fd.get("status")) as ProductStatus,
    availability: String(fd.get("availability")) as never,
    stockQty: num("stockQty") ?? null,
    leadTimeHours: num("leadTimeHours") ?? 0,
    sameDayEligible: fd.get("sameDayEligible") === "on",
    minCorporateQty: num("minCorporateQty") ?? null,
    featured: fd.get("featured") === "on",
    bestSeller: fd.get("bestSeller") === "on",
    newArrival: fd.get("newArrival") === "on",
    audience: String(fd.get("audience")) as never,
    allergens: String(fd.get("allergens") || "") || null,
    halal: String(fd.get("halal") || "") || null,
    seoTitle: String(fd.get("seoTitle") || "") || null,
    seoDescription: String(fd.get("seoDescription") || "") || null,
  };
  const before = await db.product.findUnique({ where: { id } });
  await db.product.update({ where: { id }, data });
  if (data.status === "active") {
    const approved = await db.productImage.count({ where: { productId: id, status: "approved" } });
    if (!approved) await db.product.update({ where: { id }, data: { status: "draft" } }); // publish rule
  }
  await audit(u.email, "product_update", "Product", id, { before: { priceFils: before?.priceFils, status: before?.status }, after: { priceFils: data.priceFils, status: data.status } }, u.id);
  revalidatePath(`/admin/products/${id}`);
  redirect(`/admin/products/${id}?saved=1`);
}

// ───────── Partner ─────────
export async function triggerPartnerSync(fd: FormData) {
  const u = await requireRole(["admin"]);
  const limit = Number(fd.get("limit") || 0) || undefined;
  try {
    await runPartnerSync({ sourceKey: "june_flowers", trigger: "manual", limit, actor: u.email });
  } catch (e) {
    redirect(`/admin/partner?error=${encodeURIComponent((e as Error).message)}`);
  }
  revalidatePath("/admin/partner");
  redirect("/admin/partner?ran=1");
}

export async function savePartnerSettings(fd: FormData) {
  const u = await requireRole(["admin"]);
  await db.partnerSource.update({
    where: { key: "june_flowers" },
    data: {
      defaultMarkupPct: Number(fd.get("defaultMarkupPct") || 0),
      cutoffTime: String(fd.get("cutoffTime") || "") || null,
      fulfilmentEmail: String(fd.get("fulfilmentEmail") || "") || null,
      fulfilmentWhatsapp: String(fd.get("fulfilmentWhatsapp") || "") || null,
      writtenPermissionConfirmed: fd.get("writtenPermissionConfirmed") === "on",
      imageTermsNote: String(fd.get("imageTermsNote") || "") || null,
      adapter: String(fd.get("adapter") || "woo_store_api"),
    },
  });
  await audit(u.email, "partner_settings", "PartnerSource", "june_flowers", Object.fromEntries(fd), u.id);
  revalidatePath("/admin/partner");
}

export async function saveMapping(fd: FormData) {
  const u = await requireRole(["admin"]);
  const id = String(fd.get("id"));
  await db.partnerCategoryMapping.update({
    where: { id },
    data: { categoryId: String(fd.get("categoryId") || "") || null, occasionSlug: String(fd.get("occasionSlug") || "") || null, ignore: fd.get("ignore") === "on" },
  });
  await audit(u.email, "partner_mapping", "PartnerCategoryMapping", id, null, u.id);
  revalidatePath("/admin/partner");
}

export async function addMarkupRule(fd: FormData) {
  const u = await requireRole(["admin"]);
  const src = await db.partnerSource.findUniqueOrThrow({ where: { key: "june_flowers" } });
  await db.partnerMarkupRule.create({ data: { sourceId: src.id, scope: String(fd.get("scope")), scopeId: String(fd.get("scopeId")), markupPct: Number(fd.get("markupPct")), roundTo: Number(fd.get("roundTo") || 500) } });
  await audit(u.email, "markup_rule_add", "PartnerMarkupRule", null, Object.fromEntries(fd), u.id);
  revalidatePath("/admin/partner");
}

export async function acknowledgeChanges() {
  await requireRole();
  await db.partnerProductChange.updateMany({ where: { acknowledged: false }, data: { acknowledged: true } });
  revalidatePath("/admin/partner");
}

// ───────── Orders ─────────
export async function setOrderStatus(id: string, fd: FormData) {
  const u = await requireRole();
  const status = String(fd.get("status")) as OrderStatus;
  const note = String(fd.get("note") || "") || null;
  const o = await db.order.update({ where: { id }, data: { status }, include: { recipients: true } });
  await db.orderEvent.create({ data: { orderId: id, status, note, actor: u.email, visibleToCustomer: fd.get("internal") !== "on" } });
  if (status === "delivered") await db.delivery.updateMany({ where: { recipientId: { in: o.recipients.map((r) => r.id) } }, data: { status: "delivered", deliveredAt: new Date(), signatureName: String(fd.get("signatureName") || "") || null } });
  if (["dispatched", "delivered"].includes(status)) {
    const url = `${siteUrl()}${o.locale === "ar" ? "/ar" : ""}/order/${o.publicToken}`;
    await sendEmail({ to: o.email, subject: `Order ${o.number}: ${status === "delivered" ? "delivered" : "on its way"}`, html: layout({ title: status === "delivered" ? "Delivered with care" : "Your gift is on its way", body: `<p>Order ${o.number} is ${status === "delivered" ? "delivered" : "out for delivery today"}.</p>`, cta: { label: "View order", href: url } }) });
    if (o.consentWhatsapp) await sendWhatsApp({ to: o.phone, kind: "order_update", refType: "Order", refId: o.id, body: `Monàra · Order ${o.number} is ${status === "delivered" ? "delivered" : "on its way"}. Details: ${url}` });
  }
  await audit(u.email, "order_status", "Order", id, { status, note }, u.id);
  revalidatePath(`/admin/orders/${id}`);
}

// ───────── Enquiries ─────────
export async function setEnquiryStatus(id: string, fd: FormData) {
  const u = await requireRole(["admin", "staff", "cake_maker"]);
  const status = String(fd.get("status"));
  const note = String(fd.get("note") || "");
  const finalAed = Number(fd.get("finalPriceAed") || 0);
  const e = await db.cakeEnquiry.update({ where: { id }, data: { status, ...(finalAed ? { finalPriceFils: Math.round(finalAed * 100) } : {}) } });
  if (note) await db.enquiryNote.create({ data: { enquiryId: id, author: u.email, body: note } });
  await audit(u.email, "cake_enquiry_status", "CakeEnquiry", id, { status, finalAed }, u.id);
  if (status === "quote_confirmed" && e.finalPriceFils) {
    await sendEmail({ to: e.email, subject: `Your cake quote ${e.reference}`, html: layout({ title: "Your confirmed cake quote", body: `<p>Final price: <strong>${formatAED(e.finalPriceFils)}</strong>. Please review the design and reply to approve before we send a payment link.</p>` }) });
  }
  revalidatePath(`/admin/enquiries/${id}`);
}

/** Quote-to-order: create a Stripe payment link for deposit or full payment (human-confirmed price only). */
export async function createEnquiryPaymentLink(id: string, fd: FormData) {
  const u = await requireRole(["admin", "staff"]);
  const e = await db.cakeEnquiry.findUniqueOrThrow({ where: { id } });
  if (!e.finalPriceFils) redirect(`/admin/enquiries/${id}?error=Set%20and%20confirm%20a%20final%20price%20first`);
  const pct = Number(fd.get("depositPct") || 100);
  const amount = Math.round((e.finalPriceFils! * pct) / 100);
  const s = stripe();
  let url: string;
  if (s) {
    const price = await s.prices.create({ currency: "aed", unit_amount: amount, product_data: { name: `Custom cake ${e.reference}${pct < 100 ? ` — ${pct}% deposit` : ""}` } });
    const link = await s.paymentLinks.create({ line_items: [{ price: price.id, quantity: 1 }], metadata: { cakeEnquiryId: e.id } });
    url = link.url;
  } else {
    url = `${siteUrl()}/custom-cake/${e.publicToken}?demo_payment=1`;
  }
  await db.cakeEnquiry.update({ where: { id }, data: { paymentLink: url, status: "payment_link_sent" } });
  await sendEmail({ to: e.email, subject: `Payment link for ${e.reference}`, html: layout({ title: "Your payment link", body: `<p>Amount: ${formatAED(amount)}${pct < 100 ? ` (${pct}% deposit)` : ""}.</p>`, cta: { label: "Pay securely", href: url } }) });
  await audit(u.email, "cake_payment_link", "CakeEnquiry", id, { amount }, u.id);
  revalidatePath(`/admin/enquiries/${id}`);
}

export async function resendEnquiryWhatsApp(id: string) {
  const u = await requireRole(["admin", "staff"]);
  const e = await db.cakeEnquiry.findUniqueOrThrow({ where: { id }, include: { maker: true, notes: { where: { author: "system" }, take: 1 } } });
  if (!e.maker) return;
  const card = e.notes[0]?.body.replace(/^Card: /, "");
  await sendWhatsApp({
    to: e.maker.whatsapp,
    kind: "cake_enquiry",
    refType: "CakeEnquiry",
    refId: e.id,
    body: `(Resent) Cake enquiry ${e.reference} — ${e.customerName}\n${e.designSummary ?? ""}\nChat with customer: ${waLink(e.phone)}`,
    mediaUrl: card ? (card.startsWith("http") ? card : `${siteUrl()}${card}`) : undefined,
  });
  await audit(u.email, "cake_whatsapp_resend", "CakeEnquiry", id, null, u.id);
  revalidatePath(`/admin/enquiries/${id}`);
}

export async function setQuoteStatus(id: string, fd: FormData) {
  const u = await requireRole();
  await db.quote.update({ where: { id }, data: { status: String(fd.get("status")) } });
  await audit(u.email, "quote_status", "Quote", id, { status: fd.get("status") }, u.id);
  revalidatePath("/admin/quotes");
}

export async function setLeadStatus(id: string, fd: FormData) {
  await requireRole();
  await db.lead.update({ where: { id }, data: { status: String(fd.get("status")) } });
  revalidatePath("/admin/leads");
}

// ───────── Settings & content ─────────
export async function saveSettingsJson(key: keyof AllSettings, fd: FormData) {
  const u = await requireRole(["admin"]);
  let value: unknown;
  try {
    value = JSON.parse(String(fd.get("json")));
  } catch {
    redirect(`/admin/settings?error=${key}`);
  }
  await saveSetting(key, value as never);
  await audit(u.email, "settings_update", "Setting", key, value, u.id);
  revalidatePath("/", "layout");
  redirect(`/admin/settings?saved=${key}`);
}

export async function saveZone(id: string, fd: FormData) {
  const u = await requireRole(["admin"]);
  const aed = (k: string) => (fd.get(k) ? Math.round(Number(fd.get(k)) * 100) : null);
  await db.deliveryZone.update({
    where: { id },
    data: {
      feeFils: aed("fee") ?? 0,
      freeOverFils: aed("freeOver"),
      sameDayCutoff: String(fd.get("cutoff") || "") || null,
      minLeadHours: Number(fd.get("minLeadHours") || 0),
      dailyCapacity: fd.get("capacity") ? Number(fd.get("capacity")) : null,
      active: fd.get("active") === "on",
      isPlaceholder: fd.get("isPlaceholder") === "on",
    },
  });
  await audit(u.email, "zone_update", "DeliveryZone", id, Object.fromEntries(fd), u.id);
  revalidatePath("/admin/delivery");
}

export async function addBlackout(fd: FormData) {
  const u = await requireRole(["admin", "staff"]);
  await db.blackoutDate.create({ data: { date: new Date(String(fd.get("date"))), emirate: String(fd.get("emirate") || "") || null, reason: String(fd.get("reason") || "") || null } });
  await audit(u.email, "blackout_add", "BlackoutDate", null, Object.fromEntries(fd), u.id);
  revalidatePath("/admin/delivery");
}

export async function removeBlackout(id: string) {
  await requireRole(["admin", "staff"]);
  await db.blackoutDate.delete({ where: { id } });
  revalidatePath("/admin/delivery");
}

export async function toggleTestimonial(id: string) {
  const u = await requireRole(["admin"]);
  const t = await db.testimonial.findUniqueOrThrow({ where: { id } });
  if (t.isPlaceholder && !t.approved) redirect("/admin/content?error=Replace%20placeholder%20text%20with%20a%20real%2C%20consented%20testimonial%20before%20approving");
  await db.testimonial.update({ where: { id }, data: { approved: !t.approved } });
  await audit(u.email, "testimonial_toggle", "Testimonial", id, null, u.id);
  revalidatePath("/admin/content");
}

export async function savePolicy(id: string, fd: FormData) {
  const u = await requireRole(["admin"]);
  await db.policy.update({ where: { id }, data: { body: String(fd.get("body")), bodyAr: String(fd.get("bodyAr") || "") || null, needsLegalReview: fd.get("needsLegalReview") === "on" } });
  await audit(u.email, "policy_update", "Policy", id, null, u.id);
  revalidatePath("/admin/content");
}

export async function saveBanner(id: string, fd: FormData) {
  const u = await requireRole(["admin", "staff"]);
  await db.banner.update({
    where: { id },
    data: {
      title: String(fd.get("title")),
      subtitle: String(fd.get("subtitle") || "") || null,
      ctaHref: String(fd.get("ctaHref") || "") || null,
      startsAt: fd.get("startsAt") ? new Date(String(fd.get("startsAt"))) : null,
      endsAt: fd.get("endsAt") ? new Date(String(fd.get("endsAt"))) : null,
      active: fd.get("active") === "on",
    },
  });
  await audit(u.email, "banner_update", "Banner", id, null, u.id);
  revalidatePath("/admin/content");
}

/** PDPL/GDPR: anonymise a customer's personal data across orders/leads/enquiries. */
export async function eraseCustomerData(fd: FormData) {
  const u = await requireRole(["admin"]);
  const email = String(fd.get("email")).toLowerCase().trim();
  const anon = `erased-${Date.now()}@redacted.invalid`;
  await db.$transaction([
    db.order.updateMany({ where: { email }, data: { email: anon, phone: "redacted", customerName: "Redacted", billing: Prisma.DbNull } }),
    db.lead.updateMany({ where: { email }, data: { email: null, phone: null, name: "Redacted", message: null } }),
    db.cakeEnquiry.updateMany({ where: { email }, data: { email: anon, phone: "redacted", customerName: "Redacted", description: null } }),
    db.quote.updateMany({ where: { email }, data: { email: anon, phone: "redacted", contactName: "Redacted" } }),
    db.user.updateMany({ where: { email }, data: { deletedAt: new Date(), email: anon, name: null, phone: null, passwordHash: null } }),
  ]);
  await audit(u.email, "data_erasure", "Customer", null, { emailHash: Buffer.from(email).toString("base64").slice(0, 12) }, u.id);
  redirect("/admin/settings?erased=1");
}
