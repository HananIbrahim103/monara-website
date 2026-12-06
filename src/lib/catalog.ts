/**
 * Catalogue queries for the storefront.
 * Visibility rule: only `active` products, and only `approved` images, are ever returned.
 */
import { cache } from "react";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { cakeSpec, type CakeSpec } from "./cake-addons";

export type Locale = "en" | "ar";

export const pick = <T extends Record<string, unknown>>(o: T, field: string, locale: string): string => {
  const ar = o[`${field}Ar`];
  return (locale === "ar" && typeof ar === "string" && ar ? ar : (o[field] as string)) ?? "";
};

export const BUDGETS: Record<string, { min?: number; max?: number }> = {
  u150: { max: 15000 },
  "150-300": { min: 15000, max: 30000 },
  "300-600": { min: 30000, max: 60000 },
  "600-1500": { min: 60000, max: 150000 },
  vip: { min: 150000 },
};

const approvedImages = {
  where: { status: "approved" as const, url4x5: { not: null } },
  orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
};

const cardInclude = {
  images: { ...approvedImages, take: 6 },
  variants: { orderBy: { sortOrder: "asc" as const }, select: { priceFils: true } },
} satisfies Prisma.ProductInclude;

export type CardProduct = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  short: string;
  type: string;
  priceFils: number;
  fromPrice: boolean;
  priceIsPlaceholder: boolean;
  availability: string;
  stockQty: number | null;
  leadTimeHours: number;
  source: string;
  image: { url: string; alt: string; isPlaceholder: boolean; attribution: string | null } | null;
  /** Square renditions, main picture first. */
  images: string[];
  hoverImage: string | null;
  cake: CakeSpec | null;
  isSample: boolean;
}

export function toCard(p: CardProduct, locale: string): ProductCardData {
  const prices = p.variants.map((v) => v.priceFils);
  const min = prices.length ? Math.min(...prices) : p.priceFils;
  const img = p.images[0];
  return {
    id: p.id,
    slug: p.slug,
    name: pick(p, "name", locale),
    short: pick(p, "shortDescription", locale),
    type: p.type,
    priceFils: min,
    fromPrice: prices.length > 1 && new Set(prices).size > 1,
    priceIsPlaceholder: p.priceIsPlaceholder,
    availability: p.availability,
    stockQty: p.stockQty,
    leadTimeHours: p.leadTimeHours,
    source: p.source,
    image: img?.url4x5 ? { url: img.url4x5, alt: (locale === "ar" && img.altAr) || img.alt || p.name, isPlaceholder: img.isPlaceholder, attribution: img.attribution } : null,
    images: p.images.map((x) => x.url1x1 ?? x.url4x5!).filter(Boolean),
    hoverImage: p.images[1] ? (p.images[1].url1x1 ?? p.images[1].url4x5) : null,
    cake: cakeSpec(p.personalisation),
    isSample: p.isSample,
  };
}

export interface ListFilters {
  category?: string; // includes descendants
  collection?: string;
  occasion?: string;
  categories?: string[]; // any of these sub-categories (sidebar filter)
  occasions?: string[]; // any of these occasions (sidebar filter)
  minFils?: number; // price slider
  maxFils?: number;
  budget?: string;
  audience?: "corporate" | "personal";
  dietary?: string;
  types?: string[];
  flags?: "bestSeller" | "newArrival" | "featured";
  ids?: string[];
  excludeIds?: string[];
  sort?: "featured" | "price_asc" | "price_desc" | "new";
  limit?: number;
}

export const getCategoryBySlug = cache(async (slug: string) =>
  db.category.findUnique({ where: { slug }, include: { children: { orderBy: { sortOrder: "asc" } }, parent: true } }),
);

export const getNavTaxonomy = cache(async () => {
  const [cats, collections, occasions] = await Promise.all([
    db.category.findMany({ where: { parentId: null }, include: { children: { where: { OR: [{ isEnquiry: true }, { products: { some: { product: { status: "active" } } } }] }, orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" } }),
    db.occasion.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return { cats, collections, occasions };
});

export async function listProducts(f: ListFilters, locale: string) {
  const and: Prisma.ProductWhereInput[] = [{ status: "active" }, { images: { some: { status: "approved" } } }];
  if (f.category) {
    const cat = await db.category.findUnique({ where: { slug: f.category }, include: { children: true } });
    if (!cat) return [];
    const ids = [cat.id, ...cat.children.map((c) => c.id)];
    and.push({ categories: { some: { categoryId: { in: ids } } } });
  }
  if (f.collection) and.push({ collections: { some: { collection: { slug: f.collection } } } });
  if (f.occasion) and.push({ occasions: { some: { occasion: { slug: f.occasion } } } });
  if (f.categories?.length) and.push({ categories: { some: { category: { slug: { in: f.categories } } } } });
  if (f.occasions?.length) and.push({ occasions: { some: { occasion: { slug: { in: f.occasions } } } } });
  if (f.minFils != null || f.maxFils != null) and.push({ priceFils: { ...(f.minFils != null ? { gte: f.minFils } : {}), ...(f.maxFils != null ? { lte: f.maxFils } : {}) } });
  if (f.budget && BUDGETS[f.budget]) {
    const b = BUDGETS[f.budget];
    and.push({ priceFils: { ...(b.min != null ? { gte: b.min } : {}), ...(b.max != null ? { lt: b.max } : {}) } });
  }
  if (f.audience) and.push({ audience: { in: [f.audience, "both"] } });
  if (f.dietary) and.push({ dietary: { has: f.dietary } });
  if (f.types?.length) and.push({ type: { in: f.types as never } });
  if (f.flags) and.push({ [f.flags]: true });
  if (f.ids) and.push({ id: { in: f.ids } });
  if (f.excludeIds?.length) and.push({ id: { notIn: f.excludeIds } });

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    f.sort === "price_asc"
      ? [{ priceFils: "asc" }]
      : f.sort === "price_desc"
        ? [{ priceFils: "desc" }]
        : f.sort === "new"
          ? [{ newArrival: "desc" }, { createdAt: "desc" }]
          : [{ featured: "desc" }, { bestSeller: "desc" }, { source: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }];

  const rows = await db.product.findMany({ where: { AND: and }, include: cardInclude, orderBy, take: f.limit ?? 60 });
  return rows.map((p) => toCard(p, locale));
}

/**
 * Sidebar facets for a listing page: how many products sit in each sub-category and occasion,
 * and the price range — computed over the page's base scope (ignoring the visitor's own filters).
 */
export async function listFacets(base: Pick<ListFilters, "category" | "occasion" | "types">) {
  const and: Prisma.ProductWhereInput[] = [{ status: "active" }, { images: { some: { status: "approved" } } }];
  if (base.category) {
    const cat = await db.category.findUnique({ where: { slug: base.category }, include: { children: true } });
    if (!cat) return { categories: {}, occasions: {}, minFils: 0, maxFils: 0 };
    and.push({ categories: { some: { categoryId: { in: [cat.id, ...cat.children.map((c) => c.id)] } } } });
  }
  if (base.occasion) and.push({ occasions: { some: { occasion: { slug: base.occasion } } } });
  if (base.types?.length) and.push({ type: { in: base.types as never } });
  const rows = await db.product.findMany({
    where: { AND: and },
    select: { priceFils: true, categories: { select: { category: { select: { slug: true } } } }, occasions: { select: { occasion: { select: { slug: true } } } } },
  });
  const categories: Record<string, number> = {};
  const occasions: Record<string, number> = {};
  for (const r of rows) {
    for (const c of r.categories) categories[c.category.slug] = (categories[c.category.slug] ?? 0) + 1;
    for (const o of r.occasions) occasions[o.occasion.slug] = (occasions[o.occasion.slug] ?? 0) + 1;
  }
  const prices = rows.map((r) => r.priceFils);
  return { categories, occasions, minFils: prices.length ? Math.min(...prices) : 0, maxFils: prices.length ? Math.max(...prices) : 0 };
}

export async function searchProducts(q: string, locale: string, limit = 48) {
  const term = q.trim().slice(0, 80);
  if (!term) return [];
  const ids = await db.$queryRaw<{ id: string }[]>`
    SELECT p.id FROM "Product" p
    WHERE p.status = 'active'
      AND (
        to_tsvector('simple', p.name || ' ' || coalesce(p."shortDescription", '') || ' ' || coalesce(p."nameAr", '') || ' ' || coalesce(p."shortDescriptionAr", ''))
          @@ websearch_to_tsquery('simple', ${term})
        OR p.name ILIKE ${"%" + term + "%"}
        OR p."nameAr" ILIKE ${"%" + term + "%"}
      )
    ORDER BY ts_rank(to_tsvector('simple', p.name || ' ' || coalesce(p."shortDescription", '')), websearch_to_tsquery('simple', ${term})) DESC
    LIMIT ${limit}`;
  if (!ids.length) return [];
  const cards = await listProducts({ ids: ids.map((r) => r.id), limit }, locale);
  const order = new Map(ids.map((r, i) => [r.id, i]));
  return cards.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

export const getProduct = cache(async (slug: string) =>
  db.product.findFirst({
    where: { slug, status: "active" },
    include: {
      images: approvedImages,
      variants: { orderBy: { sortOrder: "asc" } },
      categories: { include: { category: { include: { parent: true } } } },
      collections: { include: { collection: true } },
      occasions: { include: { occasion: true } },
      reviews: { where: { status: "approved" }, orderBy: { createdAt: "desc" }, take: 20 },
      bundle: { include: { items: { include: { product: { include: cardInclude } } } } },
    },
  }),
);

export type FullProduct = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

export async function relatedProducts(p: FullProduct, locale: string, limit = 8) {
  const catIds = p.categories.map((c) => c.categoryId);
  const rows = await db.product.findMany({
    where: { status: "active", id: { not: p.id }, categories: { some: { categoryId: { in: catIds } } }, images: { some: { status: "approved" } } },
    include: cardInclude,
    orderBy: [{ bestSeller: "desc" }, { featured: "desc" }],
    take: limit,
  });
  return rows.map((r) => toCard(r, locale));
}

/** "Complete the gift" — cross-type suggestions (cake ↔ flowers ↔ card). */
export async function completeTheLook(p: FullProduct, locale: string) {
  const want = p.type === "cake" ? ["flowers", "addon"] : p.type === "flowers" ? ["cake", "addon"] : p.type === "hamper" ? ["flowers", "addon"] : ["addon"];
  const rows = await db.product.findMany({
    where: { status: "active", type: { in: want as never }, images: { some: { status: "approved" } } },
    include: cardInclude,
    orderBy: [{ type: "asc" }, { bestSeller: "desc" }, { priceFils: "asc" }],
    take: 6,
  });
  return rows.map((r) => toCard(r, locale));
}

export async function activeBanner() {
  const now = new Date();
  return db.banner.findFirst({
    where: { active: true, OR: [{ startsAt: null }, { startsAt: { lte: now } }], AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] },
    orderBy: { startsAt: "desc" },
  });
}

export interface NavProduct {
  slug: string;
  name: string;
  image: string;
  priceFils: number;
  fromPrice: boolean;
}

/**
 * Product photography for the header mega-menus:
 *  - `panels`: three products per menu (cakes, flowers, hampers, bundles, corporate)
 *  - `occasions`: one product image per occasion (distinct where possible)
 */
export const getNavMedia = cache(async (locale: string) => {
  const three = (f: ListFilters) => listProducts({ ...f, limit: 3 }, locale);
  const [cakes, flowers, hampers, bundles, chocolates, corporate] = await Promise.all([
    three({ category: "cakes", sort: "featured" }),
    three({ category: "flowers", sort: "featured" }),
    three({ category: "hampers", sort: "featured" }),
    three({ category: "bundles", types: ["bundle"], sort: "featured" }),
    three({ category: "chocolates", sort: "featured" }),
    three({ audience: "corporate", types: ["hamper"], collection: "client-appreciation" }),
  ]);
  const slim = (cards: ProductCardData[]): NavProduct[] =>
    cards.filter((c) => c.image).map((c) => ({ slug: c.slug, name: c.name, image: c.image!.url, priceFils: c.priceFils, fromPrice: c.fromPrice }));

  const rows = await db.product.findMany({
    where: { status: "active", images: { some: { status: "approved", url4x5: { not: null } } }, occasions: { some: {} } },
    select: { occasions: { select: { occasion: { select: { slug: true } } } }, images: { ...approvedImages, take: 1, select: { url1x1: true, url4x5: true } } },
    orderBy: [{ bestSeller: "desc" }, { featured: "desc" }, { sortOrder: "asc" }],
  });
  const occasions: Record<string, string> = {};
  const used = new Set<string>();
  const bySlug = new Map<string, string[]>();
  for (const r of rows) {
    const url = r.images[0]?.url1x1 ?? r.images[0]?.url4x5;
    if (!url) continue;
    for (const o of r.occasions) bySlug.set(o.occasion.slug, [...(bySlug.get(o.occasion.slug) ?? []), url]);
  }
  // Fewest options first, so scarce occasions get first pick of distinct images
  for (const [slug, urls] of [...bySlug.entries()].sort((a, b) => a[1].length - b[1].length)) {
    const url = urls.find((u) => !used.has(u)) ?? urls[0];
    occasions[slug] = url;
    used.add(url);
  }

  return {
    panels: { cakes: slim(cakes), flowers: slim(flowers), hampers: slim(hampers), bundles: slim(bundles), chocolates: slim(chocolates), corporate: slim(corporate) },
    occasions,
  };
});
