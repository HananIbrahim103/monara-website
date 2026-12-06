import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { guard, zodError } from "@/lib/http";
import { notifyStaff } from "@/lib/notify";

const schema = z.object({
  kind: z.enum(["contact", "callback", "newsletter", "consultation", "bouquet"]),
  name: z.string().trim().max(120).optional(),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional(),
  topic: z.string().trim().max(80).optional(),
  message: z.string().trim().max(4000).optional(),
  preferredTime: z.string().trim().max(60).optional(),
  timezone: z.string().max(60).optional(),
  desk: z.string().max(20).optional(),
  consent: z.boolean().optional(),
  pageUrl: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const g = guard(req, { key: "leads", limit: 8 });
  if (g) return g;
  const body = await req.json().catch(() => ({}));
  if (body.company_website) return NextResponse.json({ ok: true }); // honeypot
  const parsed = schema.safeParse(body);
  if (!parsed.success) return zodError(parsed.error);
  const d = parsed.data;
  if (d.kind === "newsletter" && (!d.email || !d.consent)) return NextResponse.json({ error: "consent_required" }, { status: 422 });
  if (d.kind === "callback" && !d.phone) return NextResponse.json({ error: "phone_required" }, { status: 422 });
  const lead = await db.lead.create({ data: { ...d, email: d.email || null, consent: Boolean(d.consent) } });
  if (d.kind !== "newsletter") {
    await notifyStaff(`New ${d.kind} request${d.name ? ` from ${d.name}` : ""}`, [
      ["Kind", d.kind],
      ["Name", d.name],
      ["Email", d.email],
      ["Phone", d.phone],
      ["Topic", d.topic],
      ["Preferred time", d.preferredTime ? `${d.preferredTime} (${d.timezone ?? "tz unknown"})` : undefined],
      ["Desk", d.desk],
      ["Message", d.message],
      ["Page", d.pageUrl],
    ]);
  }
  return NextResponse.json({ ok: true, id: lead.id });
}
