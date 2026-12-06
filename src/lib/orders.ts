/**
 * Order creation & lifecycle. Every price, fee and date is recomputed server-side.
 */
import crypto from "node:crypto";
import { z } from "zod";
import { db } from "./db";
import { getCart, linePrice } from "./cart";
import { computeTotals } from "./pricing";
import { validate } from "./delivery-server";
import { getSettings } from "./settings";
import { esc, layout, rowsTable, sendEmail } from "./email";
import { formatAED } from "./money";
import { siteUrl } from "./contact";
import { audit } from "./audit";
import { sendWhatsApp } from "./whatsapp";

const phone = z.string().trim().min(7).max(25).regex(/^[+\d][\d\s()-]+$/, "invalid_phone");

export const checkoutSchema = z.object({
  locale: z.enum(["en", "ar"]).default("en"),
  customer: z.object({ name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(200), phone, company: z.string().trim().max(160).optional() }),
  recipients: z
    .array(
      z.object({
        key: z.string().max(20),
        name: z.string().trim().min(2).max(120),
        phone,
        company: z.string().trim().max(160).optional(),
        emirate: z.string().min(2).max(30),
        area: z.string().trim().min(2).max(120),
        building: z.string().trim().min(1).max(160),
        street: z.string().trim().max(160).optional(),
        instructions: z.string().trim().max(500).optional(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        slotId: z.string().min(1),
        cardMessage: z.string().trim().max(250).optional(),
        surprise: z.boolean().optional(),
        discreet: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(50),
  assignments: z.record(z.string(), z.string()).default({}),
  billing: z.object({ needInvoice: z.boolean().default(false), company: z.string().trim().max(160).optional(), trn: z.string().trim().max(30).optional(), po: z.string().trim().max(60).optional() }).default({ needInvoice: false }),
  payment: z.enum(["stripe", "demo"]),
  consentWhatsapp: z.boolean().default(false),
  consentMarketing: z.boolean().default(false),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export class CheckoutError extends Error {
  constructor(public code: string, public detail?: unknown) {
    super(code);
  }
}

async function nextNumber() {
  const yy = new Date().getUTCFullYear().toString().slice(2);
  for (let i = 0; i < 5; i++) {
    const n = `MN-${yy}${crypto.randomInt(10000, 99999)}`;
    if (!(await db.order.findUnique({ where: { number: n } }))) return n;
  }
  return `MN-${yy}${Date.now().toString().slice(-7)}`;
}

export async function createOrderFromCart(input: CheckoutInput) {
  const cart = await getCart(false);
  if (!cart || !cart.items.length) throw new CheckoutError("empty");
  const settings = await getSettings();
  const unavailable = cart.items.filter((i) => i.product.status !== "active" || i.product.availability === "unavailable");
  if (unavailable.length) throw new CheckoutError("unavailable", unavailable.map((i) => i.product.name));

  const recipientKeys = new Set(input.recipients.map((r) => r.key));
  const assign = (itemId: string) => {
    const k = input.assignments[itemId];
    return k && recipientKeys.has(k) ? k : input.recipients[0].key;
  };

  // Validate each recipient's delivery against the items routed to them
  const perRecipient = new Map<string, { subtotal: number; feeFils: number; freeOverFils: number | null; slotLabel: string }>();
  for (const r of input.recipients) {
    const items = cart.items.filter((i) => assign(i.id) === r.key);
    if (!items.length) continue;
    const v = await validate(r.emirate, r.date, r.slotId, items.map((i) => i.productId));
    if (!v.ok) throw new CheckoutError(v.reason, { recipient: r.key });
    perRecipient.set(r.key, {
      subtotal: items.reduce((s, i) => s + linePrice(i) * i.qty, 0),
      feeFils: v.zone.feeFils,
      freeOverFils: v.zone.freeOverFils,
      slotLabel: v.slot?.label ?? "",
    });
  }

  const totals = computeTotals({
    lines: cart.items.map((i) => ({ unitFils: linePrice(i), qty: i.qty })),
    deliveries: [...perRecipient.values()].map((d) => ({ feeFils: d.feeFils, freeOverFils: d.freeOverFils, subtotalFils: d.subtotal })),
    vatRate: settings.business.vatRate,
  });

  const order = await db.$transaction(async (tx) => {
    const o = await tx.order.create({
      data: {
        number: await nextNumber(),
        publicToken: crypto.randomBytes(18).toString("base64url"),
        status: "pending_payment",
        cartId: cart.id,
        email: input.customer.email,
        phone: input.customer.phone,
        customerName: input.customer.name,
        billing: input.billing.needInvoice ? { company: input.billing.company, trn: input.billing.trn, name: input.customer.name } : undefined,
        poNumber: input.billing.po || null,
        subtotalFils: totals.subtotalFils,
        deliveryFils: totals.deliveryFils,
        discountFils: totals.discountFils,
        vatFils: totals.vatFils,
        totalFils: totals.totalFils,
        locale: input.locale,
        paymentMethod: input.payment,
        consentWhatsapp: input.consentWhatsapp,
        consentMarketing: input.consentMarketing,
        audience: input.customer.company || input.billing.needInvoice || input.billing.po ? "corporate" : "personal",
      },
    });
    const recipientIds = new Map<string, string>();
    for (const r of input.recipients) {
      if (!perRecipient.has(r.key)) continue;
      const rec = await tx.orderRecipient.create({
        data: {
          orderId: o.id,
          name: r.name,
          phone: r.phone,
          company: r.company,
          emirate: r.emirate,
          area: r.area,
          building: r.building,
          street: r.street,
          instructions: [r.instructions, r.surprise ? "SURPRISE — do not call before arrival" : "", r.discreet ? "Discreet packaging" : ""].filter(Boolean).join(" · ") || null,
          deliveryDate: new Date(`${r.date}T00:00:00Z`),
          slotId: r.slotId,
          slotLabel: perRecipient.get(r.key)!.slotLabel,
          cardMessage: r.cardMessage || null,
          delivery: { create: {} },
        },
      });
      recipientIds.set(r.key, rec.id);
    }
    for (const i of cart.items) {
      const variant = i.variantId ? i.product.variants.find((v) => v.id === i.variantId) : null;
      await tx.orderItem.create({
        data: {
          orderId: o.id,
          productId: i.productId,
          variantId: i.variantId,
          name: i.product.name,
          variantName: variant?.name,
          unitFils: linePrice(i),
          qty: i.qty,
          source: i.product.source,
          personalisation: i.addons.length ? { ...(i.personalisation as object), addons: i.addons.map((a) => `${a.name} (${formatAED(a.priceFils)})`) } : (i.personalisation ?? undefined),
          recipientId: recipientIds.get(assign(i.id)),
        },
      });
    }
    await tx.orderEvent.create({ data: { orderId: o.id, status: "pending_payment", note: "Order created", actor: "customer" } });
    return tx.order.findUniqueOrThrow({ where: { id: o.id }, include: { items: true } });
  });
  await audit(input.customer.email, "order_created", "Order", order.id, { number: order.number, total: order.totalFils });
  return order;
}

/** Payment confirmed (webhook or demo). Idempotent. */
export async function markOrderPaid(orderId: string, provider: string, providerRef: string, raw?: unknown) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: { include: { product: { include: { partnerSource: true } } } }, recipients: true } });
  if (!order || order.status !== "pending_payment") return order;
  await db.$transaction([
    db.payment.create({ data: { orderId, provider, providerRef, amountFils: order.totalFils, status: "succeeded", raw: (raw ?? undefined) as never } }),
    db.order.update({ where: { id: orderId }, data: { status: "received" } }),
    db.orderEvent.create({ data: { orderId, status: "received", note: `Payment received (${provider})`, actor: "system" } }),
    ...order.items
      .filter((i) => i.product.availability === "limited" && i.product.stockQty != null)
      .map((i) => db.product.update({ where: { id: i.productId }, data: { stockQty: { decrement: i.qty } } })),
  ]);
  // Clear the cart that produced this order
  if (order.cartId) await db.cartItem.deleteMany({ where: { cartId: order.cartId, createdAt: { lte: order.createdAt } } }).catch(() => {});
  await sendOrderConfirmation(order.id);
  await routePartnerItems(order.id);
  return order;
}

export async function sendOrderConfirmation(orderId: string) {
  const o = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, recipients: true } });
  const ar = o.locale === "ar";
  const url = `${siteUrl()}${ar ? "/ar" : ""}/order/${o.publicToken}`;
  const items = o.items.map((i) => `<tr><td style="padding:6px 0">${esc(i.name)}${i.variantName ? ` — ${esc(i.variantName)}` : ""} × ${i.qty}</td><td style="text-align:right">${formatAED(i.unitFils * i.qty, o.locale)}</td></tr>`).join("");
  const body = `<p>${ar ? `شكرًا لك ${esc(o.customerName)}، تم استلام طلبك.` : `Thank you, ${esc(o.customerName)}. We've received your order and our team is preparing it with care.`}</p>
<table width="100%" style="border-collapse:collapse;margin:12px 0">${items}
<tr><td style="padding:6px 0;border-top:1px solid #EFE6D3">${ar ? "التوصيل" : "Delivery"}</td><td style="text-align:right;border-top:1px solid #EFE6D3">${formatAED(o.deliveryFils, o.locale)}</td></tr>
<tr><td style="padding:6px 0"><strong>${ar ? "الإجمالي" : "Total"}</strong></td><td style="text-align:right"><strong>${formatAED(o.totalFils, o.locale)}</strong></td></tr>
<tr><td colspan="2" style="color:#5F5450;font-size:12px">${ar ? "يشمل ضريبة القيمة المضافة" : "Includes VAT of"} ${formatAED(o.vatFils, o.locale)}</td></tr></table>
${o.recipients.map((r) => rowsTable([[ar ? "إلى" : "To", `${r.name}, ${r.area}, ${r.emirate.replace("_", " ")}`], [ar ? "التاريخ" : "Date", `${r.deliveryDate.toISOString().slice(0, 10)} · ${r.slotLabel ?? ""}`], [ar ? "البطاقة" : "Card", r.cardMessage]])).join("")}`;
  await sendEmail({ to: o.email, subject: ar ? `تأكيد الطلب ${o.number}` : `Your Monàra order ${o.number}`, html: layout({ title: ar ? "تم تأكيد طلبك" : "Your order is confirmed", body, dir: ar ? "rtl" : "ltr", cta: { label: ar ? "عرض الطلب" : "View your order", href: url } }) });
  const s = await getSettings();
  await sendEmail({ to: process.env.STAFF_NOTIFY_EMAIL ?? s.contact.email, subject: `[Monàra] New order ${o.number} · ${formatAED(o.totalFils)}`, html: layout({ title: `New order ${o.number}`, body: rowsTable([["Customer", `${o.customerName} · ${o.email} · ${o.phone}`], ["Total", formatAED(o.totalFils)], ["PO", o.poNumber]]) + items }) });
}

/** Route partner-sourced items to the partner (email + optional WhatsApp). */
export async function routePartnerItems(orderId: string) {
  const o = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: { include: { product: { include: { partnerSource: true } }, recipient: true } } } });
  const bySource = new Map<string, typeof o.items>();
  for (const i of o.items) if (i.product.partnerSource) bySource.set(i.product.partnerSource.id, [...(bySource.get(i.product.partnerSource.id) ?? []), i]);
  for (const items of bySource.values()) {
    const src = items[0].product.partnerSource!;
    const rows = items.map((i) => [
      `${i.name} × ${i.qty}`,
      `Partner ref ${i.product.partnerProductId} · deliver ${i.recipient?.deliveryDate.toISOString().slice(0, 10)} ${i.recipient?.slotLabel ?? ""} to ${i.recipient?.name}, ${i.recipient?.area}, ${i.recipient?.emirate}${i.recipient?.cardMessage ? ` · Card: “${i.recipient.cardMessage}”` : ""}`,
    ]) as [string, string][];
    if (src.fulfilmentEmail) await sendEmail({ to: src.fulfilmentEmail, subject: `Monàra order ${o.number} — fulfilment request`, html: layout({ title: `Fulfilment request · ${o.number}`, body: `<p>Please prepare the following for Monàra. Do not include your own branding or pricing inside the delivery.</p>${rowsTable(rows)}` }) });
    if (src.fulfilmentWhatsapp) await sendWhatsApp({ to: src.fulfilmentWhatsapp, kind: "partner_order", refType: "Order", refId: o.id, body: `Monàra order ${o.number}\n${rows.map((r) => `• ${r[0]} — ${r[1]}`).join("\n")}` });
    await db.orderItem.updateMany({ where: { id: { in: items.map((i) => i.id) } }, data: { fulfilmentStatus: "sent_to_partner" } });
    await db.orderEvent.create({ data: { orderId: o.id, status: "received", note: `${items.length} item(s) routed to ${src.name}`, actor: "system", visibleToCustomer: false } });
  }
}
