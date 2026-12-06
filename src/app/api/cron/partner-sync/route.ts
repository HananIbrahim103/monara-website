import { NextResponse, type NextRequest } from "next/server";
import { runPartnerSync } from "@/lib/partner/sync";

export const maxDuration = 300; // Vercel Hobby maximum (Pro allows up to 800)
export const dynamic = "force-dynamic";

/**
 * Scheduled partner re-sync (every 6h). Called by Vercel Cron (vercel.json) or any scheduler with
 *   Authorization: Bearer $CRON_SECRET
 * Production runs are additionally gated by PARTNER_SYNC_ENABLED + written permission.
 */
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const r = await runPartnerSync({ sourceKey: "june_flowers", trigger: "schedule" });
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 409 });
  }
}
