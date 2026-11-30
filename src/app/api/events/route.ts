import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/http";

/** First-party analytics sink (server-side events; mirrors to GA4 via Measurement Protocol when configured). */
export async function POST(req: NextRequest) {
  if (!rateLimit(req, "events", 240, 60_000)) return new NextResponse(null, { status: 204 });
  try {
    const body = await req.json();
    const name = String(body.name ?? "").slice(0, 60);
    if (!/^[a-z0-9_]+$/.test(name)) return new NextResponse(null, { status: 204 });
    await db.analyticsEvent.create({
      data: { name, props: body.props ?? {}, path: String(body.path ?? "").slice(0, 300), sessionId: req.cookies.get("monarch_cart")?.value?.slice(0, 12) ?? null },
    });
    const mid = process.env.NEXT_PUBLIC_GA4_ID;
    const secret = process.env.GA4_API_SECRET;
    if (mid && secret) {
      fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${mid}&api_secret=${secret}`, {
        method: "POST",
        body: JSON.stringify({ client_id: req.cookies.get("monarch_cart")?.value ?? "anon", events: [{ name, params: body.props ?? {} }] }),
      }).catch(() => {});
    }
  } catch {
    /* ignore malformed */
  }
  return new NextResponse(null, { status: 204 });
}
