import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { cartCount, getCart, linePrice } from "@/lib/cart";
import { guard, jsonError, zodError } from "@/lib/http";
import { pick } from "@/lib/catalog";
import { addonsAllowed, cakeSpec, needsTopperText } from "@/lib/cake-addons";

export const dynamic = "force-dynamic";

const personalisation = z
  .object({
    recipientName: z.string().trim().max(80).optional(),
    cardMessage: z.string().trim().max(250).optional(),
    ribbon: z.string().trim().max(40).optional(),
    cakeMessage: z.string().trim().max(60).optional(),
    note: z.string().trim().max(250).optional(),
    addons: z.array(z.string().max(60)).max(20).optional(),
    topperText: z.string().trim().max(30).optional(),
  })
  .partial()
  .optional();

const addSchema = z.object({ productId: z.string().min(1), variantId: z.string().optional().nullable(), qty: z.number().int().min(1).max(500), personalisation });
const patchSchema = z.object({ itemId: z.string().min(1), qty: z.number().int().min(1).max(500).optional(), variantId: z.string().nullable().optional(), personalisation });

/** Add-ons must exist, suit this cake, and come with topper text where the topper needs it. */
async function addonsOk(pers: z.infer<typeof personalisation>, product: { personalisation: unknown }) {
  const list = pers?.addons ?? [];
  if (!list.length) return true;
  const spec = cakeSpec(product.personalisation);
  if (!spec || !addonsAllowed(list, spec.customisable)) return false;
  if (needsTopperText(list) && !pers?.topperText) return false;
  return (await db.cakeAddon.count({ where: { slug: { in: list }, active: true } })) === list.length;
}

async function serialise(locale: string) {
  const cart = await getCart(false);
  if (!cart) return { count: 0, items: [], subtotalFils: 0 };
  const items = cart.items.map((i) => {
    const unit = linePrice(i);
    const variant = i.variantId ? i.product.variants.find((v) => v.id === i.variantId) : null;
    return {
      id: i.id,
      productId: i.productId,
      slug: i.product.slug,
      type: i.product.type,
      name: pick(i.product, "name", locale),
      variantId: i.variantId,
      variantName: variant ? pick(variant, "name", locale) : null,
      variants: i.product.variants.map((v) => ({ id: v.id, name: pick(v, "name", locale), priceFils: v.priceFils })),
      image: i.product.images[0]?.url1x1 ?? null,
      qty: i.qty,
      unitFils: unit,
      lineFils: unit * i.qty,
      personalisation: i.personalisation,
      addons: i.addons.map((a) => ({ slug: a.slug, name: pick(a, "name", locale), priceFils: a.priceFils })),
      leadTimeHours: i.product.leadTimeHours,
      sameDayEligible: i.product.sameDayEligible,
      cutoffOverride: i.product.cutoffOverride,
      emiratesServed: i.product.emiratesServed,
      available: i.product.status === "active" && i.product.availability !== "unavailable",
    };
  });
  return { count: cartCount(cart), items, subtotalFils: items.reduce((s, i) => s + i.lineFils, 0) };
}

export async function GET(req: NextRequest) {
  const locale = req.nextUrl.searchParams.get("locale") ?? "en";
  const data = await serialise(locale);
  if (req.nextUrl.searchParams.get("summary")) return NextResponse.json({ count: data.count });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const g = guard(req, { key: "cart", limit: 60 });
  if (g) return g;
  const parsed = addSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const { productId, variantId, qty, personalisation: pers } = parsed.data;
  const product = await db.product.findFirst({ where: { id: productId, status: "active" }, include: { variants: true } });
  if (!product || product.availability === "unavailable") return jsonError(404, "unavailable");
  if (variantId && !product.variants.some((v) => v.id === variantId)) return jsonError(422, "invalid_variant");
  if (product.availability === "limited" && product.stockQty != null && qty > product.stockQty) return jsonError(409, "insufficient_stock");
  if (!(await addonsOk(pers, product))) return jsonError(422, "invalid_addons");
  const cart = (await getCart(true))!;
  // Merge identical lines without personalisation; personalised lines stay separate
  const same = !pers || !Object.values(pers).some((v) => (Array.isArray(v) ? v.length : v)) ? cart.items.find((i) => i.productId === productId && (i.variantId ?? null) === (variantId ?? null) && !i.personalisation) : null;
  if (same) await db.cartItem.update({ where: { id: same.id }, data: { qty: same.qty + qty } });
  else await db.cartItem.create({ data: { cartId: cart.id, productId, variantId: variantId ?? null, qty, personalisation: pers ?? undefined } });
  return NextResponse.json(await serialise(req.nextUrl.searchParams.get("locale") ?? "en"));
}

export async function PATCH(req: NextRequest) {
  const g = guard(req, { key: "cart", limit: 120 });
  if (g) return g;
  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const cart = await getCart(false);
  const item = cart?.items.find((i) => i.id === parsed.data.itemId);
  if (!item) return jsonError(404, "not_found");
  if (!(await addonsOk(parsed.data.personalisation, item.product))) return jsonError(422, "invalid_addons");
  await db.cartItem.update({
    where: { id: item.id },
    data: {
      ...(parsed.data.qty ? { qty: parsed.data.qty } : {}),
      ...(parsed.data.variantId !== undefined ? { variantId: parsed.data.variantId } : {}),
      ...(parsed.data.personalisation ? { personalisation: parsed.data.personalisation } : {}),
    },
  });
  return NextResponse.json(await serialise(req.nextUrl.searchParams.get("locale") ?? "en"));
}

export async function DELETE(req: NextRequest) {
  const g = guard(req, { key: "cart", limit: 120 });
  if (g) return g;
  const itemId = req.nextUrl.searchParams.get("itemId");
  const cart = await getCart(false);
  if (cart && itemId) await db.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
  return NextResponse.json(await serialise(req.nextUrl.searchParams.get("locale") ?? "en"));
}
