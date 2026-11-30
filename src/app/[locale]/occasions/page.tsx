import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { pick } from "@/lib/catalog";
import { Listing, type SP } from "@/components/listing/Listing";

export const metadata = { title: "Gifts for every occasion" };

export default async function OccasionsIndex({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const all = await db.occasion.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <Listing
      locale={locale}
      eyebrow={t("meta.tagline")}
      title={t("nav.occasions")}
      base={{ audience: "personal" }}
      searchParams={await searchParams}
      band="olive"
      subnav={all.map((x) => ({ href: `/occasions/${x.slug}`, label: pick(x, "name", locale) }))}
    />
  );
}
