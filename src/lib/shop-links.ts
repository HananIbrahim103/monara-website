/**
 * Banner buttons. Only the categories with a custom builder have any:
 * "Shop ready-made" and "Custom build …". Every other banner is title-only.
 */
type T = (key: string, values?: Record<string, string>) => string;

export const SHOP_CATEGORIES = ["cakes", "flowers", "hampers", "bundles", "chocolates"] as const;

export const CUSTOM_LINK: Record<string, { href: string; key: string } | undefined> = {
  cakes: { href: "/custom-cake", key: "nav.customBuildCake" },
  flowers: { href: "/build-a-bouquet", key: "nav.customBuildBouquet" },
  hampers: { href: "/custom-hamper", key: "nav.customBuildHamper" },
};

export function bannerLinks(category: string, t: T, active: "shop" | "custom" = "shop") {
  const custom = CUSTOM_LINK[category];
  if (!custom) return [];
  return [
    { href: `/${category}`, label: t("nav.shopReadymade"), active: active === "shop" },
    { href: custom.href, label: t(custom.key), active: active === "custom" },
  ];
}
