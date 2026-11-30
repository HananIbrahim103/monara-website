/**
 * Delivery scheduling — pure functions (unit-tested in tests/unit/delivery.test.ts).
 *
 * All business dates are calendar days in Asia/Dubai (UTC+4, no DST), represented
 * as "YYYY-MM-DD" strings so they are unambiguous regardless of server timezone.
 */

export const DUBAI_OFFSET_MIN = 4 * 60;

export interface ZoneRules {
  emirate: string;
  sameDayCutoff?: string | null; // "HH:mm" — null disables same-day
  minLeadHours: number;
  dailyCapacity?: number | null;
  slots: SlotRule[];
}

export interface SlotRule {
  id: string;
  label: string;
  startTime: string; // "HH:mm"
  endTime: string;
  capacity?: number | null;
}

export interface ItemRules {
  leadTimeHours: number;
  sameDayEligible: boolean;
  cutoffOverride?: string | null; // e.g. partner (June Flowers) cutoff
  emiratesServed?: string[]; // empty = all
}

export interface Constraints {
  blackouts: { date: string; emirate?: string | null }[];
  /** deliveries already booked: key `${date}` or `${date}|${slotId}` → count */
  booked?: Record<string, number>;
  /** minimum preparation buffer before a slot starts, for same-day orders */
  prepBufferHours?: number;
  horizonDays?: number;
}

/** Dubai wall-clock parts for an instant. */
export function dubaiParts(now: Date) {
  const d = new Date(now.getTime() + DUBAI_OFFSET_MIN * 60_000);
  return {
    date: d.toISOString().slice(0, 10),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
}

export const hhmmToMin = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + (m || 0);
};

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Effective cutoff = the earliest of zone cutoff and item override(s). */
export function effectiveCutoff(zone: ZoneRules, items: ItemRules[]): string | null {
  if (!zone.sameDayCutoff) return null;
  if (items.some((i) => !i.sameDayEligible)) return null;
  const cutoffs = [zone.sameDayCutoff, ...items.map((i) => i.cutoffOverride).filter(Boolean)] as string[];
  return cutoffs.sort((a, b) => hhmmToMin(a) - hhmmToMin(b))[0];
}

export function isServed(zone: ZoneRules, items: ItemRules[]) {
  return items.every((i) => !i.emiratesServed?.length || i.emiratesServed.includes(zone.emirate));
}

function isBlackout(date: string, zone: ZoneRules, c: Constraints) {
  return c.blackouts.some((b) => b.date === date && (!b.emirate || b.emirate === zone.emirate));
}

function dayFull(date: string, zone: ZoneRules, c: Constraints) {
  if (zone.dailyCapacity == null) return false;
  return (c.booked?.[date] ?? 0) >= zone.dailyCapacity;
}

/** Slots still bookable on `date`. */
export function availableSlots(date: string, now: Date, zone: ZoneRules, items: ItemRules[], c: Constraints): SlotRule[] {
  if (!isServed(zone, items) || isBlackout(date, zone, c) || dayFull(date, zone, c)) return [];
  const { date: today, minutes } = dubaiParts(now);
  const leadH = Math.max(zone.minLeadHours, ...items.map((i) => i.leadTimeHours), 0);
  const readyAt = now.getTime() + leadH * 3_600_000;
  const ready = dubaiParts(new Date(readyAt));
  if (date < ready.date) return [];

  let slots = zone.slots.filter((s) => s.capacity == null || (c.booked?.[`${date}|${s.id}`] ?? 0) < s.capacity);

  if (date === today) {
    const cutoff = effectiveCutoff(zone, items);
    if (!cutoff || minutes >= hhmmToMin(cutoff)) return [];
    const buffer = (c.prepBufferHours ?? 2) * 60;
    slots = slots.filter((s) => hhmmToMin(s.startTime) >= minutes + buffer || hhmmToMin(s.endTime) - 60 >= minutes + buffer);
  } else if (date === ready.date) {
    // Lead time ends part-way through this day: only slots ending after readiness
    slots = slots.filter((s) => hhmmToMin(s.endTime) > ready.minutes);
  }
  return slots;
}

/** Earliest deliverable date (or null if none within horizon). */
export function earliestDelivery(now: Date, zone: ZoneRules, items: ItemRules[], c: Constraints) {
  const horizon = c.horizonDays ?? 60;
  const { date: today } = dubaiParts(now);
  for (let i = 0; i <= horizon; i++) {
    const date = addDays(today, i);
    const slots = availableSlots(date, now, zone, items, c);
    if (slots.length) return { date, slots, sameDay: i === 0 };
  }
  return null;
}

/** Validate a customer's chosen date/slot server-side (never trust the client). */
export function validateSelection(
  date: string,
  slotId: string | null | undefined,
  now: Date,
  zone: ZoneRules,
  items: ItemRules[],
  c: Constraints,
): { ok: true } | { ok: false; reason: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, reason: "invalid_date" };
  if (!isServed(zone, items)) return { ok: false, reason: "emirate_not_served" };
  const slots = availableSlots(date, now, zone, items, c);
  if (!slots.length) return { ok: false, reason: "date_unavailable" };
  if (slotId && !slots.some((s) => s.id === slotId)) return { ok: false, reason: "slot_unavailable" };
  return { ok: true };
}

/** Minimum lead time for a custom cake by size/complexity (hours). */
export function cakeLeadHours(sizeLeadHours: number, tiers: number, addonsCount: number) {
  return sizeLeadHours + Math.max(0, tiers - 1) * 24 + (addonsCount >= 3 ? 24 : 0);
}
