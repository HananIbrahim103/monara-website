import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { estimate, slotsFor } from "@/lib/delivery-server";
import { rateLimit, zodError } from "@/lib/http";

export const dynamic = "force-dynamic";

const schema = z.object({
  emirate: z.string().min(2).max(30),
  productIds: z.array(z.string()).max(50).default([]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

/** POST {emirate, productIds[, date]} → earliest date, cutoff, fee (+ slots for a given date). */
export async function POST(req: NextRequest) {
  if (!rateLimit(req, "delivery", 120, 60_000)) return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const { emirate, productIds, date } = parsed.data;
  const est = await estimate(emirate, productIds);
  if (!est) return NextResponse.json({ error: "emirate_not_served" }, { status: 404 });
  const slots = date ? await slotsFor(emirate, date, productIds) : undefined;
  return NextResponse.json({ ...est, slots });
}
