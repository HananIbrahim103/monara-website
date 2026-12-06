import { getTranslations, setRequestLocale } from "next-intl/server";
import { searchProducts } from "@/lib/catalog";
import { db } from "@/lib/db";
import { Container } from "@/components/ui/Section";
import { ProductCard } from "@/components/product/ProductCard";
import { AskWhatsApp } from "@/components/site/Contact";
import { SearchIcon } from "@/components/ui/Icons";

export const metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("search");
  const q = ((await searchParams).q ?? "").trim();
  const results = q ? await searchProducts(q, locale) : [];
  if (q) await db.analyticsEvent.create({ data: { name: "search", props: { q, results: results.length } } }).catch(() => {});
  return (
    <Container className="py-14 sm:py-20">
      <form action="" className="mx-auto flex max-w-2xl items-center gap-3 border-b border-brass-500/50 pb-3" role="search">
        <SearchIcon className="text-muted" />
        <input name="q" defaultValue={q} className="w-full bg-transparent font-display text-3xl text-olive-800 outline-none placeholder:text-muted/60" placeholder={t("placeholder")} aria-label={t("placeholder")} />
      </form>
      {q && (
        <p className="mt-10 text-center text-sm text-muted" role="status">
          {results.length ? t("results", { q }) : t("none", { q })}
        </p>
      )}
      {results.length > 0 ? (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {results.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        q && (
          <div className="mt-8 flex justify-center">
            <AskWhatsApp />
          </div>
        )
      )}
    </Container>
  );
}
