import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { listProducts, pick, type ListFilters } from "@/lib/catalog";
import { Container } from "../ui/Section";
import { ProductCard } from "../product/ProductCard";
import { Filters } from "./Filters";
import { AskWhatsApp } from "../site/Contact";
import { Ornament } from "../brand/Wordmark";

export type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function filtersFromSearch(sp: SP): Partial<ListFilters> {
  const sort = one(sp.sort);
  const audience = one(sp.audience);
  return {
    budget: one(sp.budget),
    occasion: one(sp.occasion),
    dietary: one(sp.dietary),
    audience: audience === "corporate" || audience === "personal" ? audience : undefined,
    sort: sort === "price_asc" || sort === "price_desc" || sort === "new" ? sort : "featured",
  };
}

export async function Listing({
  locale,
  eyebrow,
  title,
  lead,
  base,
  searchParams,
  subnav,
  band = "plum",
  cta,
}: {
  locale: string;
  eyebrow: string;
  title: string;
  lead?: string | null;
  base: Partial<ListFilters>;
  searchParams: SP;
  subnav?: { href: string; label: string; active?: boolean }[];
  band?: "plum" | "olive" | "cream";
  cta?: { href: string; label: string };
}) {
  const t = await getTranslations("category");
  const f = { ...filtersFromSearch(searchParams), ...base, limit: 96 };
  if (searchParams.occasion && !base.occasion) f.occasion = one(searchParams.occasion);
  const [products, occasions] = await Promise.all([listProducts(f, locale), base.occasion ? Promise.resolve([]) : db.occasion.findMany({ orderBy: { sortOrder: "asc" } })]);
  const bandCls = band === "olive" ? "velvet-olive on-dark" : band === "plum" ? "velvet-plum on-dark" : "paper";
  const dark = band !== "cream";

  return (
    <>
      <section className={`${bandCls}`}>
        <Container className="py-16 text-center sm:py-24">
          <p className={`eyebrow ${dark ? "text-brass-200" : "text-brass-600"}`}>{eyebrow}</p>
          <h1 className={`mt-5 text-[2.8rem] leading-none sm:text-6xl ${dark ? "!text-logo-cream" : ""}`}>{title}</h1>
          <Ornament className={`mx-auto mt-6 h-3 w-28 ${dark ? "text-brass-300" : "text-brass-500"}`} />
          {lead && <p className={`mx-auto mt-6 max-w-xl leading-relaxed ${dark ? "text-logo-cream/85" : "text-muted"}`}>{lead}</p>}
          {subnav && subnav.length > 0 && (
            <nav className="no-scrollbar -mx-4 mt-10 flex gap-2 overflow-x-auto px-4 sm:flex-wrap sm:justify-center" aria-label={title}>
              {subnav.map((s) => (
                <Link
                  key={s.href}
                  href={s.href}
                  aria-current={s.active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-full border px-4 py-2 text-[0.78rem] uppercase tracking-[0.12em] transition ${
                    s.active ? "border-logo-cream bg-logo-cream text-plum-800" : dark ? "border-logo-cream/30 text-logo-cream hover:border-logo-cream/70" : "border-cream-300 hover:border-brass-500"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </nav>
          )}
        </Container>
      </section>
      <Container className="py-10 sm:py-14">
        <Suspense>
          <Filters occasions={occasions.map((o) => ({ slug: o.slug, name: pick(o, "name", locale) }))} />
        </Suspense>
        <p className="mt-8 text-sm text-muted" role="status">
          {t("results", { count: products.length })}
        </p>
        {products.length ? (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => (
              <ProductCard key={p.id} p={p} priority={i < 4} />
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
            <Link href={cta.href} className="btn btn-outline text-plum-700">
              {cta.label}
            </Link>
          </div>
        )}
      </Container>
    </>
  );
}
