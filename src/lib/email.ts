/**
 * Email: provider interface with Resend (HTTP API) and a "log" fallback that stores every
 * message in the OutboxEmail table (visible in Admin → Outbox) — so the whole flow can be
 * demonstrated without credentials. Templates are branded, table-based HTML for client support.
 * (React Email can replace `layout()` later without changing call sites.)
 */
import { db } from "./db";

export interface Mail {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

export async function sendEmail(m: Mail) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Monarch <hello@monarch.example>";
  if (key) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [m.to], subject: m.subject, html: m.html, reply_to: m.replyTo }),
      });
      const ok = res.ok;
      await db.outboxEmail.create({ data: { to: m.to, subject: m.subject, html: m.html, provider: "resend", status: ok ? "sent" : "failed", error: ok ? null : await res.text() } });
      return ok;
    } catch (e) {
      await db.outboxEmail.create({ data: { to: m.to, subject: m.subject, html: m.html, provider: "resend", status: "failed", error: String(e) } });
      return false;
    }
  }
  await db.outboxEmail.create({ data: { to: m.to, subject: m.subject, html: m.html, provider: "log", status: "logged" } });
  if (process.env.NODE_ENV !== "test") console.log(`[email:log] → ${m.to} · ${m.subject}`);
  return true;
}

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
export { esc };

export function layout(opts: { title: string; preheader?: string; body: string; dir?: "ltr" | "rtl"; cta?: { label: string; href: string } }) {
  const dir = opts.dir ?? "ltr";
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(opts.title)}</title></head>
<body style="margin:0;background:#F7F2E8;font-family:Georgia,'Times New Roman',serif;color:#2B2220">
<span style="display:none;max-height:0;overflow:hidden">${esc(opts.preheader ?? "")}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F2E8"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFDF8;border:1px solid #E6DAC2;border-radius:18px;overflow:hidden">
<tr><td style="background:#556340;padding:28px;text-align:center"><img src="${site}/brand/monarch-wordmark-cream.svg" alt="Monarch — Luxury Boutique" width="220" style="display:inline-block;max-width:220px;height:auto"></td></tr>
<tr><td style="padding:36px 36px 8px;text-align:${dir === "rtl" ? "right" : "left"}">
<h1 style="margin:0 0 16px;font-weight:500;font-size:28px;line-height:1.2;color:#4A1626">${esc(opts.title)}</h1>
<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#2B2220">${opts.body}</div>
${opts.cta ? `<p style="margin:28px 0 8px"><a href="${esc(opts.cta.href)}" style="display:inline-block;background:#556340;color:#F1E7C6;text-decoration:none;padding:14px 28px;border-radius:999px;font-family:Helvetica,Arial,sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase">${esc(opts.cta.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:24px 36px 32px"><div style="height:1px;background:#C2A676;opacity:.6"></div>
<p style="font-family:Helvetica,Arial,sans-serif;font-size:12px;color:#5F5450;margin:16px 0 0">Monarch — Luxury Boutique · UAE<br><a href="${site}" style="color:#4A1626">${site.replace(/^https?:\/\//, "")}</a></p></td></tr>
</table></td></tr></table></body></html>`;
}

export function rowsTable(rows: [string, unknown][]) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:8px 0">${rows
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #EFE6D3;color:#5F5450;width:38%;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #EFE6D3;white-space:pre-wrap">${esc(v)}</td></tr>`,
    )
    .join("")}</table>`;
}
