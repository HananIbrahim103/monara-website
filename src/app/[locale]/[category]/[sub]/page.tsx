import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategoryBySlug, pick } from "@/lib/catalog";
import { Listing, type SP } from "@/components/listing/Listing";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; category: string; sub: string }> }): Promise<Metadata> {
  const { locale, category, sub } = await params;
  const cat = await getCategoryBySlug(sub);
  if (!cat || cat.parent?.slug !== category) return {};
  return { title: `${pick(cat, "name", locale)} · ${pick(cat.parent, "name", locale)}`, alternates: { canonical: locale === "en" ? `/${category}/${sub}` : `/ar/${category}/${sub}` } };
}

export default async function SubCategoryPage({ params, searchParams }: { params: Promise<{ locale: string; category: string; sub: string }>; searchParams: Promise<SP> }) {
  const { locale, category, sub } = await params;
  setRequestLocale(locale);
  const cat = await getCategoryBySlug(sub);
  if (!cat || cat.parent?.slug !== category) notFound();
  const parent = await getCategoryBySlug(category);
  const t = await getTranslations();
  return (
    <Listing
      locale={locale}
      eyebrow={pick(parent!, "name", locale)}
      title={pick(cat, "name", locale)}
      lead={pick(cat, "description", locale) || pick(parent!, "description", locale)}
      base={{ category: sub }}
      searchParams={await searchParams}
      band={category === "flowers" || category === "bundles" ? "olive" : "plum"}
      subnav={[
        { href: `/${category}`, label: t("nav.shopAll", { name: pick(parent!, "name", locale) }) },
        ...parent!.children.map((c) => ({ href: c.isEnquiry ? "/custom-cake" : `/${category}/${c.slug}`, label: pick(c, "name", locale), active: c.slug === sub })),
      ]}
    />
  );
}
