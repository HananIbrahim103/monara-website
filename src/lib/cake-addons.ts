/**
 * Add-ons a shopper can put on a ready-made cake. Shared by browser and server (no I/O).
 *  - Bento cakes and fixed designs: candles only.
 *  - Customisable 1 kg cakes: toppers, candles, fresh flowers and chocolates.
 * Prices live in the CakeAddon table (Admin → Custom cakes); the group comes from the slug prefix.
 */
export type AddonGroup = "toppers" | "candles" | "flowers" | "chocolates" | "fruits";

const PREFIX: Record<AddonGroup, string> = { toppers: "topper-", candles: "candle-", flowers: "flowers-", chocolates: "choc-", fruits: "fruit-" };

export const GROUP_LABEL: Record<AddonGroup, [string, string]> = {
  toppers: ["Toppers", "التوبر"],
  candles: ["Candles", "الشموع"],
  flowers: ["Fresh flowers", "زهور طبيعية"],
  chocolates: ["Chocolates", "شوكولاتة"],
  fruits: ["Fruit", "فواكه"],
};

export const addonGroup = (slug: string) => (Object.keys(PREFIX) as AddonGroup[]).find((g) => slug.startsWith(PREFIX[g])) ?? null;

export const groupsFor = (customisable: boolean): AddonGroup[] => (customisable ? ["toppers", "candles", "flowers", "chocolates"] : ["candles"]);

/** Only one of each of these fits on a cake; candles and fruit can be combined. */
const SINGLE: AddonGroup[] = ["toppers", "flowers", "chocolates"];

export const toggleAddon = (list: string[], slug: string) => {
  if (list.includes(slug)) return list.filter((x) => x !== slug);
  const g = addonGroup(slug);
  return [...(g && SINGLE.includes(g) ? list.filter((x) => addonGroup(x) !== g) : list), slug];
};

export const needsTopperText = (list: string[]) => list.includes("topper-custom-name") || list.includes("topper-number");

/** True if every slug is allowed on this cake and no single-choice group is doubled up. */
export function addonsAllowed(list: string[], customisable: boolean) {
  const allowed = groupsFor(customisable);
  const groups = list.map(addonGroup);
  return groups.every((g) => g && allowed.includes(g)) && SINGLE.every((g) => groups.filter((x) => x === g).length <= 1) && new Set(list).size === list.length;
}

export interface CakeSpec {
  weight: string; // "½ kg" | "1 kg"
  inches: number;
  customisable: boolean;
}
export const cakeSpec = (personalisation: unknown): CakeSpec | null => (personalisation as { cake?: CakeSpec } | null)?.cake ?? null;

export interface AddonOption {
  slug: string;
  name: string;
  priceFils: number;
}
