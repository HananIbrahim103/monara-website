import { getTranslations, setRequestLocale } from "next-intl/server";
import { Listing, type SP } from "@/components/listing/Listing";

export const metadata = { title: "Gifts for every occasion" };

export default async function OccasionsIndex({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <Listing
      locale={locale}
      title={t("nav.occasions")}
      base={{}}
      searchParams={await searchParams}
    />
  );
}
