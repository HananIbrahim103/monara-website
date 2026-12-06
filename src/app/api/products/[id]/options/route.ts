import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { pick } from "@/lib/catalog";
import { rateLimit } from "@/lib/http";
import { addonGroup, cakeSpec, groupsFor } from "@/lib/cake-addons";

/** Options a shopper must choose before a product can go in the basket (used by quick-add on product cards). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!rateLimit(req, "product-options", 120, 60_000)) return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  const { id } = await params;
  const locale = req.nextUrl.searchParams.get("locale") === "ar" ? "ar" : "en";
  const p = await db.product.findFirst({ where: { id, status: "active" }, include: { variants: { orderBy: { sortOrder: "asc" } }, images: { where: { status: "approved" }, orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] } } });
  if (!p) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const pers = (p.personalisation ?? {}) as { card?: boolean; recipientName?: boolean; ribbon?: string[]; cakeMessage?: boolean };
  const spec = cakeSpec(p.personalisation);
  const addons = spec?.customisable ? await db.cakeAddon.findMany({ where: { active: true }, orderBy: { priceFils: "asc" } }) : [];
  return NextResponse.json({
    id: p.id,
    name: pick(p, "name", locale),
    priceFils: p.priceFils,
    unavailable: p.availability === "unavailable",
    variants: p.variants.map((v) => ({ id: v.id, name: pick(v, "name", locale), priceFils: v.priceFils, unavailable: v.availability === "unavailable" })),
    ribbon: pers.ribbon ?? [],
    card: Boolean(pers.card),
    cakeMessage: Boolean(pers.cakeMessage),
    customisable: Boolean(spec?.customisable),
    addons: addons.filter((a) => groupsFor(true).includes(addonGroup(a.slug)!)).map((a) => ({ slug: a.slug, name: pick(a, "name", locale), priceFils: a.priceFils })),
    images: p.images.map((i) => i.url1x1 ?? i.url4x5).filter(Boolean),
  });
}
