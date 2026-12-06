/** Server-side cart (guest-friendly; httpOnly cookie token). */
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { unitPriceForQty, type TierPrice } from "./pricing";

export const CART_COOKIE = "monarch_cart";

export async function getCartToken(create = false) {
  const jar = await cookies();
  let token = jar.get(CART_COOKIE)?.value;
  if (!token && create) {
    token = crypto.randomBytes(24).toString("base64url");
    jar.set(CART_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 60 });
  }
  return token ?? null;
}

export async function getCart(create = false) {
  const token = await getCartToken(create);
  if (!token) return null;
  const cart = await db.cart.upsert({
    where: { token },
    update: {},
    create: { token },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          product: {
            include: {
              images: { where: { status: "approved" }, orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
              variants: true,
            },
          },
        },
      },
    },
  });
  // Cake add-ons are priced live from the catalogue, never from what the browser sent.
  const slugs = [...new Set(cart.items.flatMap((i) => itemAddons(i.personalisation)))];
  const rows = slugs.length ? await db.cakeAddon.findMany({ where: { slug: { in: slugs }, active: true } }) : [];
  return {
    ...cart,
    items: cart.items.map((i) => ({
      ...i,
      addons: itemAddons(i.personalisation).flatMap((s): { slug: string; name: string; nameAr: string | null; priceFils: number }[] => {
        const a = rows.find((r) => r.slug === s);
        return a ? [{ slug: a.slug, name: a.name, nameAr: a.nameAr, priceFils: a.priceFils }] : [];
      }),
    })),
  };
}

const itemAddons = (pers: unknown): string[] => {
  const a = (pers as { addons?: unknown } | null)?.addons;
  return Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : [];
};

export type CartWithItems = NonNullable<Awaited<ReturnType<typeof getCart>>>;

/** Resolve the live unit price for a cart line (variant → tiered → base, plus cake add-ons). Never trust client prices. */
export function linePrice(item: CartWithItems["items"][number]) {
  const variant = item.variantId ? item.product.variants.find((v) => v.id === item.variantId) : null;
  const base = variant?.priceFils ?? item.product.priceFils;
  const unit = unitPriceForQty(base, item.qty, variant ? null : (item.product.tieredPricing as TierPrice[] | null));
  return unit + item.addons.reduce((s, a) => s + a.priceFils, 0);
}

export function cartCount(cart: CartWithItems | null) {
  return cart?.items.reduce((s, i) => s + i.qty, 0) ?? 0;
}
