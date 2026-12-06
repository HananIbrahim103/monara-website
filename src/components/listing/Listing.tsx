import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { listFacets, listProducts, pick, type ListFilters } from "@/lib/catalog";
import { Container } from "../ui/Section";
import { Banner, type BannerLink } from "../ui/Banner";
import { ProductCard } from "../product/ProductCard";
import { FilterDrawer, SortSelect } from "./Filters";
import { AskWhatsApp } from "../site/Contact";

export type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => (one(v) ?? "").split(",").filter(Boolean);
const aed = (v: string | string[] | undefined) => {
  const n = Number(one(v));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined;
};

export function filtersFromSearch(sp: SP): Partial<ListFilters> {
  const sort = one(sp.sort);
  return {
    categories: many(sp.cat),
    occasions: many(sp.occ),
    minFils: aed(sp.min),
    maxFils: aed(sp.max),
    sort: sort === "price_asc" || sort === "price_desc" || sort === "new" ? sort : "featured",
  };
}

/** Shop page: slim banner, then a Filters / count / Sort toolbar above a four-across grid. */
export async function Listing({
  locale,
  title,
  base,
  searchParams,
  subnav,
  cta,
  facetCategories = [],
}: {
  locale: string;
  title: string;
  base: Partial<ListFilters>;
  searchParams: SP;
  subnav?: BannerLink[];
  cta?: { href: string; label: string };
  facetCategories?: { slug: string; name: string }[];
}) {
  const t = await getTranslations("category");
  const f = { ...filtersFromSearch(searchParams), ...base, limit: 96 };
  const [products, facets, occasions] = await Promise.all([
    listProducts(f, locale),
    listFacets({ category: base.category, occasion: base.occasion, types: base.types }),
    base.occasion ? Promise.resolve([]) : db.occasion.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  const catFacets = facetCategories.map((c) => ({ ...c, count: facets.categories[c.slug] ?? 0 })).filter((c) => c.count > 0);
  const occFacets = occasions.map((o) => ({ slug: o.slug, name: pick(o, "name", locale), count: facets.occasions[o.slug] ?? 0 })).filter((o) => o.count > 0);

  return (
    <>
      <Banner title={title} links={subnav} />
      <Container className="py-8 sm:py-10">
        <Suspense>
          <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <FilterDrawer
              categories={catFacets}
              occasions={occFacets}
              priceMin={Math.floor(facets.minFils / 100)}
              priceMax={Math.ceil(facets.maxFils / 100)}
              resultCount={products.length}
            />
            <p className="order-last col-span-2 text-center font-display text-sm text-muted sm:order-none sm:col-span-1" role="status">
              {t("showing", { count: products.length })}
            </p>
            <div className="justify-self-end">
              <SortSelect />
            </div>
          </div>
        </Suspense>
        {products.length ? (
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => (
              <ProductCard key={p.id} p={p} priority={i < 4} sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 300px" />
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-12 max-w-md text-center">
            <p className="text-muted">{t("noResults")}</p>
            <div className="mt-6 flex justify-center">
              <AskWhatsApp />
            </div>
          </div>
        )}
        {cta && (
          <div className="mt-16 text-center">
            <Link href={cta.href} className="btn btn-outline text-olive-800">
              {cta.label}
            </Link>
          </div>
        )}
      </Container>
    </>
  );
}
