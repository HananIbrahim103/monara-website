/**
 * Pricing engine — pure functions, no I/O (unit-tested in tests/unit/pricing.test.ts).
 *
 * Conventions
 *  - Catalogue prices are VAT-inclusive (UAE consumer display norm); VAT is *extracted*.
 *  - Delivery fees are VAT-inclusive too.
 *  - Never invent promotions: discounts only come from a real Promotion record.
 */
import { roundTo, roundUpTo, vatFromInclusive } from "./money";

export interface TierPrice {
  minQty: number;
  priceFils: number;
}

/** Unit price for a quantity given optional volume tiers (highest qualifying tier wins). */
export function unitPriceForQty(baseFils: number, qty: number, tiers?: TierPrice[] | null) {
  if (!tiers?.length) return baseFils;
  const eligible = tiers.filter((t) => qty >= t.minQty).sort((a, b) => b.minQty - a.minQty);
  return eligible[0]?.priceFils ?? baseFils;
}

export interface MarkupRule {
  scope: "category" | "product";
  scopeId: string;
  markupPct: number;
  roundTo: number;
}

/**
 * Monarch retail price for a partner item.
 * Precedence: product rule → first matching category rule → source default.
 */
export function partnerRetailPrice(
  partnerFils: number,
  ctx: { productId?: string; categorySlugs: string[]; defaultMarkupPct: number },
  rules: MarkupRule[],
) {
  const productRule = ctx.productId ? rules.find((r) => r.scope === "product" && r.scopeId === ctx.productId) : undefined;
  const categoryRule = rules.find((r) => r.scope === "category" && ctx.categorySlugs.includes(r.scopeId));
  const rule = productRule ?? categoryRule;
  const pct = rule?.markupPct ?? ctx.defaultMarkupPct;
  const step = rule?.roundTo ?? 500;
  return roundUpTo(partnerFils * (1 + pct / 100), step);
}

export interface CartLine {
  unitFils: number;
  qty: number;
}

export interface Promotion {
  kind: "percent" | "fixed";
  value: number; // percent (e.g. 10) or fils
}

export interface TotalsInput {
  lines: CartLine[];
  /** One entry per delivery recipient: zone fee + free threshold. */
  deliveries: { feeFils: number; freeOverFils?: number | null; subtotalFils?: number }[];
  vatRate: number;
  promotion?: Promotion | null;
}

export interface Totals {
  subtotalFils: number;
  discountFils: number;
  deliveryFils: number;
  vatFils: number;
  totalFils: number;
}

export function computeTotals({ lines, deliveries, vatRate, promotion }: TotalsInput): Totals {
  const subtotalFils = lines.reduce((s, l) => s + l.unitFils * l.qty, 0);
  let discountFils = 0;
  if (promotion) {
    discountFils =
      promotion.kind === "percent" ? Math.round((subtotalFils * promotion.value) / 100) : Math.min(promotion.value, subtotalFils);
  }
  const deliveryFils = deliveries.reduce((s, d) => {
    const basis = d.subtotalFils ?? subtotalFils;
    const free = d.freeOverFils != null && basis >= d.freeOverFils;
    return s + (free ? 0 : d.feeFils);
  }, 0);
  const totalFils = subtotalFils - discountFils + deliveryFils;
  return { subtotalFils, discountFils, deliveryFils, vatFils: vatFromInclusive(totalFils, vatRate), totalFils };
}

/** How far the shopper is from free delivery (for the progress bar). */
export function freeDeliveryProgress(subtotalFils: number, freeOverFils?: number | null) {
  if (!freeOverFils) return null;
  const remaining = Math.max(0, freeOverFils - subtotalFils);
  return { remainingFils: remaining, pct: Math.min(100, Math.round((subtotalFils / freeOverFils) * 100)) };
}

/** Bundle price: sum of components less the admin-set bundle discount, rounded to AED 5. */
export function bundlePrice(componentFils: number[], discountPct: number) {
  const sum = componentFils.reduce((a, b) => a + b, 0);
  return roundTo(sum * (1 - discountPct / 100), 500);
}

// ───────────────── Custom cake estimate ─────────────────

export interface CakeEstimateInput {
  pricePerKgFils: number; // from flavour (custom flavour → highest active flavour rate)
  kg: number;
  tiers: number; // 1 = single tier
  finishFils?: number;
  fillingFils?: number;
  addons: { priceFils: number; complexity: number }[];
  deliveryFils?: number;
  rush: boolean;
  config: CakePricingConfig;
}

export interface CakePricingConfig {
  tierComplexity: number; // added multiplier per extra tier, e.g. 0.18
  rushFeePct: number; // e.g. 20
  rangeLowPct: number; // e.g. -10
  rangeHighPct: number; // e.g. +20 — honest spread for "subject to confirmation"
  minimumFils: number; // floor
}

export const DEFAULT_CAKE_PRICING: CakePricingConfig = {
  tierComplexity: 0.18,
  rushFeePct: 20,
  rangeLowPct: -10,
  rangeHighPct: 20,
  minimumFils: 15000,
};

export function estimateCake(i: CakeEstimateInput) {
  const complexity = 1 + Math.max(0, i.tiers - 1) * i.config.tierComplexity + i.addons.reduce((s, a) => s + a.complexity, 0);
  const cake = i.pricePerKgFils * i.kg * complexity;
  const extras = (i.finishFils ?? 0) + (i.fillingFils ?? 0) + i.addons.reduce((s, a) => s + a.priceFils, 0);
  let mid = Math.max(i.config.minimumFils, cake + extras);
  const rushFils = i.rush ? Math.round((mid * i.config.rushFeePct) / 100) : 0;
  mid += rushFils + (i.deliveryFils ?? 0);
  return {
    complexity: Math.round(complexity * 100) / 100,
    rushFils,
    minFils: roundTo(mid * (1 + i.config.rangeLowPct / 100), 1000),
    maxFils: roundTo(mid * (1 + i.config.rangeHighPct / 100), 1000),
  };
}

// ───────────────── Custom hamper estimate ─────────────────

export function estimateHamper(budgetPerUnitFils: number | null, quantity: number, brandingCount: number) {
  if (!budgetPerUnitFils) return null;
  // Branding adds a per-unit cost; large runs get modest efficiency. Placeholder factors — tune in admin.
  const brandingFils = brandingCount * 1500;
  const efficiency = quantity >= 100 ? 0.94 : quantity >= 25 ? 0.97 : 1;
  const unitMin = roundTo((budgetPerUnitFils + brandingFils) * 0.9 * efficiency, 500);
  const unitMax = roundTo((budgetPerUnitFils + brandingFils) * 1.1, 500);
  return { unitMinFils: unitMin, unitMaxFils: unitMax, totalMinFils: unitMin * quantity, totalMaxFils: unitMax * quantity };
}
