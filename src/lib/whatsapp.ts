/**
 * WhatsApp Business Cloud API (Meta) with logged fallback.
 * Every attempt is recorded in WhatsAppMessage (status log, visible in admin).
 * Without credentials, messages are logged with provider "log" and callers show a
 * wa.me click-to-chat fallback to the user.
 */
import { db } from "./db";

export interface WaMessage {
  to: string; // E.164 digits
  body: string;
  kind: string;
  refType?: string;
  refId?: string;
  mediaUrl?: string; // public URL of an image/PDF (e.g. the cake enquiry card)
  mediaType?: "image" | "document";
}

export function whatsappConfigured() {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

async function callGraph(payload: object) {
  const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
  });
  const json = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message: string } };
  if (!res.ok) throw new Error(json.error?.message ?? `HTTP ${res.status}`);
  return json.messages?.[0]?.id ?? null;
}

export async function sendWhatsApp(m: WaMessage) {
  const to = m.to.replace(/[^\d]/g, "");
  const rec = await db.whatsAppMessage.create({
    data: { to, body: m.body, kind: m.kind, refType: m.refType, refId: m.refId, mediaUrl: m.mediaUrl, provider: whatsappConfigured() ? "cloud_api" : "log", status: "queued" },
  });
  if (!whatsappConfigured()) {
    await db.whatsAppMessage.update({ where: { id: rec.id }, data: { status: "logged", error: "WhatsApp Cloud API not configured — wa.me fallback shown to user" } });
    return { ok: false as const, id: rec.id, fallback: true };
  }
  try {
    // NB: outside a 24h customer-service window Meta requires an approved template; set WHATSAPP_TEMPLATE_* to use one.
    let providerId: string | null = null;
    if (m.mediaUrl) {
      const type = m.mediaType ?? "image";
      providerId = await callGraph({ to, type, [type]: { link: m.mediaUrl, caption: m.body.slice(0, 1000) } });
    } else {
      providerId = await callGraph({ to, type: "text", text: { body: m.body.slice(0, 4000), preview_url: true } });
    }
    await db.whatsAppMessage.update({ where: { id: rec.id }, data: { status: "sent", providerId, attempts: { increment: 1 } } });
    return { ok: true as const, id: rec.id };
  } catch (e) {
    await db.whatsAppMessage.update({ where: { id: rec.id }, data: { status: "failed", error: (e as Error).message, attempts: { increment: 1 } } });
    await db.job.create({ data: { type: "whatsapp_retry", payload: { messageId: rec.id }, runAt: new Date(Date.now() + 5 * 60_000) } });
    return { ok: false as const, id: rec.id, fallback: true };
  }
}
