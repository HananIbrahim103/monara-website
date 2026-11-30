import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategoryBySlug, pick } from "@/lib/catalog";
import { Listing, type SP } from "@/components/listing/Listing";

const TOP = ["cakes", "flowers", "hampers", "bundles"];
const BAND: Record<string, "plum" | "olive"> = { cakes: "plum", flowers: "olive", hampers: "plum", bundles: "olive" };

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
      eyebrow={t("meta.tagline")}
      title={pick(cat, "name", locale)}
      lead={pick(cat, "description", locale)}
      base={{ category }}
      searchParams={sp}
      band={BAND[category]}
      subnav={[
        { href: `/${category}`, label: t("nav.shopAll", { name: pick(cat, "name", locale) }), active: true },
        ...cat.children.map((c) => ({ href: c.isEnquiry ? "/custom-cake" : `/${category}/${c.slug}`, label: pick(c, "name", locale) })),
      ]}
      cta={category === "cakes" ? { href: "/custom-cake", label: t("category.customCta") } : category === "hampers" ? { href: "/custom-hamper", label: t("category.customHamperCta") } : undefined}
    />
  );
}
