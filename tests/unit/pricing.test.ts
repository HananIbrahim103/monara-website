import { describe, expect, it } from "vitest";
import {
  bundlePrice,
  computeTotals,
  DEFAULT_CAKE_PRICING,
  estimateCake,
  estimateHamper,
  freeDeliveryProgress,
  partnerRetailPrice,
  unitPriceForQty,
} from "@/lib/pricing";
import { formatAED, vatFromInclusive } from "@/lib/money";

describe("money", () => {
  it("extracts 5% VAT from an inclusive amount", () => {
    expect(vatFromInclusive(10500, 0.05)).toBe(500);
    expect(vatFromInclusive(10000, 0)).toBe(0);
  });
  it("formats AED in both locales", () => {
    expect(formatAED(35000)).toBe("AED 350");
    expect(formatAED(35050)).toBe("AED 350.50");
    expect(formatAED(35000, "ar")).toContain("د.إ");
  });
});

describe("tiered pricing", () => {
  const tiers = [
    { minQty: 25, priceFils: 23000 },
    { minQty: 100, priceFils: 21000 },
  ];
  it("uses base price below first tier", () => expect(unitPriceForQty(25000, 10, tiers)).toBe(25000));
  it("uses highest qualifying tier", () => {
    expect(unitPriceForQty(25000, 25, tiers)).toBe(23000);
    expect(unitPriceForQty(25000, 150, tiers)).toBe(21000);
  });
  it("handles null tiers", () => expect(unitPriceForQty(25000, 500, null)).toBe(25000));
});

describe("partner markup", () => {
  const rules = [
    { scope: "category" as const, scopeId: "roses", markupPct: 30, roundTo: 500 },
    { scope: "product" as const, scopeId: "p1", markupPct: 10, roundTo: 100 },
  ];
  it("product rule beats category rule", () => {
    expect(partnerRetailPrice(30000, { productId: "p1", categorySlugs: ["roses"], defaultMarkupPct: 20 }, rules)).toBe(33000);
  });
  it("category rule beats default and rounds up to AED 5", () => {
    expect(partnerRetailPrice(29900, { categorySlugs: ["roses"], defaultMarkupPct: 20 }, rules)).toBe(39000);
  });
  it("falls back to default markup", () => {
    expect(partnerRetailPrice(10000, { categorySlugs: [], defaultMarkupPct: 20 }, rules)).toBe(12000);
  });
});

describe("cart totals", () => {
  it("applies free delivery threshold and extracts VAT from the full total", () => {
    const t = computeTotals({
      lines: [{ unitFils: 20000, qty: 2 }],
      deliveries: [{ feeFils: 3000, freeOverFils: 30000 }],
      vatRate: 0.05,
    });
    expect(t).toEqual({ subtotalFils: 40000, discountFils: 0, deliveryFils: 0, vatFils: 1905, totalFils: 40000 });
  });
  it("charges delivery per recipient below threshold", () => {
    const t = computeTotals({
      lines: [{ unitFils: 10000, qty: 1 }],
      deliveries: [
        { feeFils: 3000, freeOverFils: 30000 },
        { feeFils: 4500, freeOverFils: null },
      ],
      vatRate: 0.05,
    });
    expect(t.deliveryFils).toBe(7500);
    expect(t.totalFils).toBe(17500);
  });
  it("applies real promotions only when provided", () => {
    const t = computeTotals({
      lines: [{ unitFils: 10000, qty: 1 }],
      deliveries: [],
      vatRate: 0.05,
      promotion: { kind: "percent", value: 10 },
    });
    expect(t.discountFils).toBe(1000);
    expect(t.totalFils).toBe(9000);
  });
  it("free-delivery progress", () => {
    expect(freeDeliveryProgress(15000, 30000)).toEqual({ remainingFils: 15000, pct: 50 });
    expect(freeDeliveryProgress(15000, null)).toBeNull();
  });
});

describe("bundles", () => {
  it("applies bundle discount and rounds to AED 5", () => expect(bundlePrice([18000, 25000, 2500], 10)).toBe(41000));
});

describe("custom cake estimate", () => {
  it("produces an honest range, never a single price", () => {
    const e = estimateCake({
      pricePerKgFils: 18000,
      kg: 2,
      tiers: 2,
      addons: [{ priceFils: 5000, complexity: 0.1 }],
      rush: false,
      config: DEFAULT_CAKE_PRICING,
    });
    expect(e.complexity).toBe(1.28);
    // mid = 18000*2*1.28 + 5000 = 51080 → ×0.9 = 45972 → 46000 ; ×1.2 = 61296 → 61000
    expect(e.minFils).toBe(46000);
    expect(e.maxFils).toBe(61000);
  });
  it("adds a rush fee", () => {
    const base = estimateCake({ pricePerKgFils: 18000, kg: 1, tiers: 1, addons: [], rush: false, config: DEFAULT_CAKE_PRICING });
    const rush = estimateCake({ pricePerKgFils: 18000, kg: 1, tiers: 1, addons: [], rush: true, config: DEFAULT_CAKE_PRICING });
    expect(rush.rushFils).toBeGreaterThan(0);
    expect(rush.maxFils).toBeGreaterThan(base.maxFils);
  });
  it("respects the minimum order value", () => {
    const e = estimateCake({ pricePerKgFils: 5000, kg: 0.5, tiers: 1, addons: [], rush: false, config: DEFAULT_CAKE_PRICING });
    // floor 15000 → 13500..18000 → rounded to AED 10
    expect(e.minFils).toBe(14000);
    expect(e.maxFils).toBe(18000);
  });
});

describe("hamper estimate", () => {
  it("returns null without a budget", () => expect(estimateHamper(null, 10, 0)).toBeNull());
  it("scales totals by quantity", () => {
    const e = estimateHamper(25000, 50, 1)!;
    expect(e.totalMinFils).toBe(e.unitMinFils * 50);
    expect(e.unitMaxFils).toBeGreaterThan(e.unitMinFils);
  });
});
