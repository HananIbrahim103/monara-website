import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategoryBySlug, pick } from "@/lib/catalog";
import { Listing, type SP } from "@/components/listing/Listing";
import { SHOP_CATEGORIES, bannerLinks } from "@/lib/shop-links";

const TOP: readonly string[] = SHOP_CATEGORIES;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; category: string }> }): Promise<Metadata> {
  const { locale, category } = await params;
  const cat = TOP.includes(category) ? await getCategoryBySlug(category) : null;
  if (!cat) return {};
  const name = pick(cat, "name", locale);
  const titles: Record<string, string> = {
    hampers: locale === "ar" ? "سلال هدايا فاخرة في الإمارات" : "Luxury Hampers UAE",
    flowers: locale === "ar" ? "توصيل زهور فاخرة في دبي" : "Luxury Flowers Delivery Dubai",
    cakes: locale === "ar" ? "كيك مخصّص في دبي" : "Celebration & Custom Cakes Dubai",
    bundles: locale === "ar" ? "باقات كيك وزهور" : "Cake & Flower Gift Bundles UAE",
    chocolates: locale === "ar" ? "شوكولاتة فاخرة في دبي" : "Luxury Chocolate Gifts Dubai",
  };
  return {
    title: titles[category] ?? name,
    description: pick(cat, "description", locale) || undefined,
    alternates: { canonical: locale === "en" ? `/${category}` : `/ar/${category}`, languages: { en: `/${category}`, ar: `/ar/${category}` } },
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ locale: string; category: string }>; searchParams: Promise<SP> }) {
  const { locale, category } = await params;
  if (!TOP.includes(category)) notFound();
  setRequestLocale(locale);
  const cat = await getCategoryBySlug(category);
  if (!cat) notFound();
  const t = await getTranslations();
  const sp = await searchParams;
  return (
    <Listing
      locale={locale}
      title={pick(cat, "name", locale)}
      base={{ category }}
      searchParams={sp}
      subnav={bannerLinks(category, t as never)}
      facetCategories={cat.children.filter((c) => !c.isEnquiry).map((c) => ({ slug: c.slug, name: pick(c, "name", locale) }))}
      cta={category === "cakes" ? { href: "/custom-cake", label: t("category.customCta") } : category === "hampers" ? { href: "/custom-hamper", label: t("category.customHamperCta") } : undefined}
    />
  );
}
