import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCategoryBySlug, pick } from "@/lib/catalog";
import { Listing, type SP } from "@/components/listing/Listing";
import { bannerLinks } from "@/lib/shop-links";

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
  const t = await getTranslations();
  return (
    <Listing
      locale={locale}
      title={pick(cat, "name", locale)}
      base={{ category: sub }}
      searchParams={await searchParams}
      subnav={bannerLinks(category, t as never)}
    />
  );
}
