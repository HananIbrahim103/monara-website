import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { pick } from "@/lib/catalog";
import { Listing, type SP } from "@/components/listing/Listing";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const o = await db.occasion.findUnique({ where: { slug } });
  return o ? { title: `${pick(o, "name", locale)} ${locale === "ar" ? "— هدايا" : "Gifts"}` } : {};
}

export default async function OccasionPage({ params, searchParams }: { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<SP> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [o, all] = await Promise.all([db.occasion.findUnique({ where: { slug } }), db.occasion.findMany({ orderBy: { sortOrder: "asc" } })]);
  if (!o) notFound();
  const t = await getTranslations();
  return (
    <Listing
      locale={locale}
      eyebrow={t("nav.occasions")}
      title={pick(o, "name", locale)}
      base={{ occasion: slug }}
      searchParams={await searchParams}
      band="plum"
      subnav={all.map((x) => ({ href: `/occasions/${x.slug}`, label: pick(x, "name", locale), active: x.slug === slug }))}
    />
  );
}
