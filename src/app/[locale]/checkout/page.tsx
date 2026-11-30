import { getTranslations, setRequestLocale } from "next-intl/server";
import { availableMethods } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { Container } from "@/components/ui/Section";
import { Checkout } from "@/components/checkout/Checkout";

export const metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ cancelled?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("checkout");
  const s = await getSettings();
  const { cancelled } = await searchParams;
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="mb-8 text-5xl">{t("title")}</h1>
      {cancelled && <p className="mb-6 rounded-xl bg-cream-100 p-4 text-sm">{locale === "ar" ? "تم إلغاء الدفع — سلتك محفوظة." : "Payment was cancelled — your basket is saved."}</p>}
      <Checkout methods={availableMethods()} vatRate={s.business.vatRate} />
    </Container>
  );
}
