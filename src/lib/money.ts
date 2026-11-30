/** Money helpers. All amounts are integer fils (1 AED = 100 fils). */

export const toFils = (aed: number) => Math.round(aed * 100);
export const toAed = (fils: number) => fils / 100;

export function formatAED(fils: number, locale: string = "en", opts: { decimals?: boolean } = {}) {
  const aed = fils / 100;
  const decimals = opts.decimals ?? !Number.isInteger(aed);
  const n = new Intl.NumberFormat(locale === "ar" ? "ar-AE" : "en-AE", {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(aed);
  return locale === "ar" ? `${n} د.إ` : `AED ${n}`;
}

/** VAT portion contained in a VAT-inclusive amount. rate = 0.05 for 5%. */
export function vatFromInclusive(inclusiveFils: number, rate: number) {
  if (rate <= 0) return 0;
  return Math.round((inclusiveFils * rate) / (1 + rate));
}

/** Round up to the nearest `step` fils (e.g. 500 = AED 5). */
export function roundUpTo(fils: number, step: number) {
  if (step <= 1) return Math.round(fils);
  return Math.ceil(fils / step) * step;
}

/** Round to nearest `step` fils. */
export function roundTo(fils: number, step: number) {
  if (step <= 1) return Math.round(fils);
  return Math.round(fils / step) * step;
}
