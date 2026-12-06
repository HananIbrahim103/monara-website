import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { pick } from "@/lib/catalog";
import { Listing, type SP } from "@/components/listing/Listing";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = await db.collection.findUnique({ where: { slug } });
  if (!c) return {};
  return { title: `${pick(c, "name", locale)} ${locale === "ar" ? "— هدايا الشركات" : "— Corporate Gifts UAE"}`, description: pick(c, "description", locale) || undefined };
}

export default async function CollectionPage({ params, searchParams }: { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<SP> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const c = await db.collection.findUnique({ where: { slug } });
  if (!c) notFound();
  const t = await getTranslations();
  return (
    <Listing
      locale={locale}
      title={pick(c, "name", locale)}
      base={{ collection: slug }}
      searchParams={await searchParams}
      cta={{ href: "/corporate/quote", label: t("nav.requestQuote") }}
    />
  );
}
