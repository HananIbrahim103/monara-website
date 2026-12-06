import { describe, expect, it } from "vitest";
import { availableSlots, cakeLeadHours, earliestDelivery, effectiveCutoff, validateSelection, type ZoneRules } from "@/lib/delivery";
import { onlineStatus, type BusinessHours } from "@/lib/hours";

const dubai: ZoneRules = {
  emirate: "dubai",
  sameDayCutoff: "14:00",
  minLeadHours: 0,
  dailyCapacity: 50,
  slots: [
    { id: "am", label: "10:00 – 14:00", startTime: "10:00", endTime: "14:00" },
    { id: "pm", label: "14:00 – 18:00", startTime: "14:00", endTime: "18:00" },
    { id: "eve", label: "18:00 – 22:00", startTime: "18:00", endTime: "22:00" },
  ],
};
const flowers = { leadTimeHours: 0, sameDayEligible: true };
const cake = { leadTimeHours: 48, sameDayEligible: false };
const morning = new Date("2026-12-01T05:00:00Z"); // 09:00 Dubai (Tue)
const afternoon = new Date("2026-12-01T11:00:00Z"); // 15:00 Dubai

describe("delivery scheduling", () => {
  it("allows same-day before cutoff, honouring the prep buffer", () => {
    const r = earliestDelivery(morning, dubai, [flowers], { blackouts: [] })!;
    expect(r.date).toBe("2026-12-01");
    expect(r.sameDay).toBe(true);
    // 09:00 + 2h buffer = 11:00 → AM slot (10–14) still usable as it ends ≥ 1h after
    expect(r.slots.map((s) => s.id)).toEqual(["am", "pm", "eve"]);
  });
  it("rolls to tomorrow after cutoff", () => {
    const r = earliestDelivery(afternoon, dubai, [flowers], { blackouts: [] })!;
    expect(r.date).toBe("2026-12-02");
    expect(r.sameDay).toBe(false);
  });
  it("per-product cutoff override tightens same-day", () => {
    expect(effectiveCutoff(dubai, [flowers, { ...flowers, cutoffOverride: "12:00" }])).toBe("12:00");
    const lateMorning = new Date("2026-12-01T08:30:00Z"); // 12:30 Dubai
    const r = earliestDelivery(lateMorning, dubai, [{ ...flowers, cutoffOverride: "12:00" }], { blackouts: [] })!;
    expect(r.date).toBe("2026-12-02");
  });
  it("respects made-to-order lead time", () => {
    const r = earliestDelivery(morning, dubai, [cake], { blackouts: [] })!;
    expect(r.date).toBe("2026-12-03");
    expect(r.slots[0].id).toBe("am"); // ready 09:00, AM slot ends 14:00
  });
  it("skips blackout dates (global and per-emirate)", () => {
    const r = earliestDelivery(afternoon, dubai, [flowers], {
      blackouts: [{ date: "2026-12-02" }, { date: "2026-12-03", emirate: "dubai" }],
    })!;
    expect(r.date).toBe("2026-12-04");
  });
  it("skips days at capacity", () => {
    const r = earliestDelivery(afternoon, dubai, [flowers], { blackouts: [], booked: { "2026-12-02": 50 } })!;
    expect(r.date).toBe("2026-12-03");
  });
  it("hides full slots", () => {
    const zone = { ...dubai, slots: dubai.slots.map((s) => ({ ...s, capacity: 5 })) };
    const slots = availableSlots("2026-12-02", afternoon, zone, [flowers], { blackouts: [], booked: { "2026-12-02|am": 5 } });
    expect(slots.map((s) => s.id)).toEqual(["pm", "eve"]);
  });
  it("blocks emirates a product does not serve", () => {
    const v = validateSelection("2026-12-02", null, morning, dubai, [{ ...flowers, emiratesServed: ["abu_dhabi"] }], { blackouts: [] });
    expect(v).toEqual({ ok: false, reason: "emirate_not_served" });
  });
  it("rejects a same-day slot after cutoff", () => {
    const v = validateSelection("2026-12-01", "eve", afternoon, dubai, [flowers], { blackouts: [] });
    expect(v.ok).toBe(false);
  });
  it("cake lead time grows with tiers and decoration", () => {
    expect(cakeLeadHours(48, 1, 0)).toBe(48);
    expect(cakeLeadHours(48, 3, 3)).toBe(120);
  });
});

describe("business hours", () => {
  const day: [string, string] = ["09:00", "21:00"];
  const hours: BusinessHours = {
    week: { "0": day, "1": day, "2": day, "3": day, "4": day, "5": ["14:00", "21:00"], "6": day },
    replyWithinMinutesOnline: 15,
  };
  it("is online during hours", () => expect(onlineStatus(morning, hours).online).toBe(true));
  it("is offline at night and reports next opening", () => {
    const night = new Date("2026-12-01T19:00:00Z"); // 23:00 Dubai
    const s = onlineStatus(night, hours);
    expect(s.online).toBe(false);
    if (!s.online) expect(s.nextOpenTime).toBe("09:00");
  });
});
