/** DB-backed wrappers around the pure delivery engine (lib/delivery.ts). */
import { db } from "./db";
import { addDays, dubaiParts, effectiveCutoff, earliestDelivery, availableSlots, validateSelection, type Constraints, type ItemRules, type ZoneRules } from "./delivery";
import { getSettings } from "./settings";

export async function loadZone(emirate: string) {
  const z = await db.deliveryZone.findFirst({ where: { emirate, active: true }, include: { slots: { where: { active: true }, orderBy: { startTime: "asc" } } } });
  if (!z) return null;
  const rules: ZoneRules = {
    emirate: z.emirate,
    sameDayCutoff: z.sameDayCutoff,
    minLeadHours: z.minLeadHours,
    dailyCapacity: z.dailyCapacity,
    slots: z.slots.map((s) => ({ id: s.id, label: s.label, startTime: s.startTime, endTime: s.endTime, capacity: s.capacity })),
  };
  return { zone: z, rules };
}

export async function loadConstraints(emirate: string): Promise<Constraints> {
  const s = await getSettings();
  const today = dubaiParts(new Date()).date;
  const horizonEnd = addDays(today, s.delivery.horizonDays);
  const [blackouts, booked] = await Promise.all([
    db.blackoutDate.findMany({ where: { date: { gte: new Date(today), lte: new Date(horizonEnd) } } }),
    db.orderRecipient.findMany({
      where: { emirate, deliveryDate: { gte: new Date(today) }, order: { status: { notIn: ["cancelled", "pending_payment"] } } },
      select: { deliveryDate: true, slotId: true },
    }),
  ]);
  const counts: Record<string, number> = {};
  for (const b of booked) {
    const d = b.deliveryDate.toISOString().slice(0, 10);
    counts[d] = (counts[d] ?? 0) + 1;
    if (b.slotId) counts[`${d}|${b.slotId}`] = (counts[`${d}|${b.slotId}`] ?? 0) + 1;
  }
  return {
    blackouts: blackouts.map((b) => ({ date: b.date.toISOString().slice(0, 10), emirate: b.emirate })),
    booked: counts,
    prepBufferHours: s.delivery.prepBufferHours,
    horizonDays: s.delivery.horizonDays,
  };
}

export async function itemRulesFor(productIds: string[]): Promise<ItemRules[]> {
  if (!productIds.length) return [{ leadTimeHours: 0, sameDayEligible: true }];
  const products = await db.product.findMany({
    where: { id: { in: productIds } },
    select: { leadTimeHours: true, sameDayEligible: true, cutoffOverride: true, emiratesServed: true },
  });
  return products.map((p) => ({ leadTimeHours: p.leadTimeHours, sameDayEligible: p.sameDayEligible, cutoffOverride: p.cutoffOverride, emiratesServed: p.emiratesServed }));
}

export async function estimate(emirate: string, productIds: string[], now = new Date()) {
  const z = await loadZone(emirate);
  if (!z) return null;
  const [items, c] = await Promise.all([itemRulesFor(productIds), loadConstraints(emirate)]);
  const served = items.every((i) => !i.emiratesServed?.length || i.emiratesServed.includes(emirate));
  const first = served ? earliestDelivery(now, z.rules, items, c) : null;
  return {
    emirate,
    served,
    feeFils: z.zone.feeFils,
    freeOverFils: z.zone.freeOverFils,
    cutoff: effectiveCutoff(z.rules, items),
    isPlaceholder: z.zone.isPlaceholder,
    earliest: first ? { date: first.date, sameDay: first.sameDay, slots: first.slots.map((s) => ({ id: s.id, label: s.label })) } : null,
  };
}

export async function slotsFor(emirate: string, date: string, productIds: string[], now = new Date()) {
  const z = await loadZone(emirate);
  if (!z) return [];
  const [items, c] = await Promise.all([itemRulesFor(productIds), loadConstraints(emirate)]);
  return availableSlots(date, now, z.rules, items, c).map((s) => ({ id: s.id, label: s.label }));
}

export async function validate(emirate: string, date: string, slotId: string | null, productIds: string[], now = new Date()) {
  const z = await loadZone(emirate);
  if (!z) return { ok: false as const, reason: "emirate_not_served" };
  const [items, c] = await Promise.all([itemRulesFor(productIds), loadConstraints(emirate)]);
  const v = validateSelection(date, slotId, now, z.rules, items, c);
  return v.ok ? { ...v, zone: z.zone, slot: z.rules.slots.find((s) => s.id === slotId) ?? null } : v;
}
