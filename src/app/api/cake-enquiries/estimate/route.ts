import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { computeCakeEstimate } from "@/lib/cake";
import { rateLimit, zodError } from "@/lib/http";

const schema = z.object({
  flavourSlug: z.string().max(60).nullish(),
  customFlavour: z.string().max(200).nullish(),
  fillingSlug: z.string().max(60).nullish(),
  finishSlug: z.string().max(60).nullish(),
  sizeSlug: z.string().max(30),
  tiers: z.number().int().min(1).max(5),
  addons: z.array(z.string().max(60)).max(30),
  fulfilment: z.enum(["delivery", "pickup"]),
  emirate: z.string().max(30).nullish(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  if (!rateLimit(req, "cake-est", 120, 60_000)) return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const e = await computeCakeEstimate({ ...parsed.data, date: parsed.data.date || null });
  return NextResponse.json({ startFils: e.startFils, minFils: e.minFils, maxFils: e.maxFils, earliest: e.earliest, leadHours: e.leadHours, rush: e.rush, tooEarly: e.tooEarly, servings: e.size.servings });
}
