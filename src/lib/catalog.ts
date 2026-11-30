/**
 * Catalogue queries for the storefront.
 * Visibility rule: only `active` products, and only `approved` images, are ever returned.
 */
import { cache } from "react";
import { Prisma } from "@prisma/client";
import { db } from "./db";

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
  images: { ...approvedImages, take: 2 },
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
  hoverImage: string | null;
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
    hoverImage: p.images[1]?.url4x5 ?? null,
    isSample: p.isSample,
  };
}

export interface ListFilters {
  category?: string; // includes descendants
  collection?: string;
  occasion?: string;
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
    db.category.findMany({ where: { parentId: null }, include: { children: { orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } }),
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
