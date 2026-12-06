import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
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
  const o = await db.occasion.findUnique({ where: { slug } });
  if (!o) notFound();
  return (
    <Listing
      locale={locale}
      title={pick(o, "name", locale)}
      base={{ occasion: slug }}
      searchParams={await searchParams}
    />
  );
}
