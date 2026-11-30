import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSettings } from "@/lib/settings";
import { Container } from "@/components/ui/Section";
import { QuoteForm } from "@/components/forms/QuoteForm";
import { OnlineIndicator } from "@/components/site/Contact";
import { Ornament } from "@/components/brand/Wordmark";

export const metadata = { title: "Request a corporate quote" };

export default async function QuotePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ product?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("corporate");
  const s = await getSettings();
  const { product } = await searchParams;
  return (
    <Container className="grid gap-12 py-14 lg:grid-cols-[1fr_1.6fr] lg:py-20">
      <div>
        <p className="eyebrow text-brass-600">{t("eyebrow")}</p>
        <h1 className="mt-4 text-5xl leading-tight">{t("quoteTitle")}</h1>
        <Ornament className="mt-5 h-3 w-24 text-brass-500" />
        <p className="mt-6 leading-relaxed text-muted">{t("quoteLead", { time: locale === "ar" ? s.features.enquiryResponseTimeAr : s.features.enquiryResponseTime })}</p>
        <OnlineIndicator className="mt-6 text-sm text-muted" />
        <p className="mt-8 rounded-2xl bg-cream-100 p-5 text-sm leading-relaxed text-muted">{t("taxNote")}</p>
      </div>
      <div className="rounded-[24px] border border-cream-300 bg-[#fffdf8] p-6 sm:p-10">
        <QuoteForm product={product} />
      </div>
    </Container>
  );
}
