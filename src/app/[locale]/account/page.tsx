import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/ui/Section";

export const metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  return (
    <Container className="max-w-2xl py-14 sm:py-20">
      <section className="rounded-xl bg-cream-100 p-8">
        <h1 className="text-4xl">{t("signIn")}</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          {locale === "ar"
            ? "حسابات العملاء والشركات (سجل الطلبات، العناوين المحفوظة، قوائم المستلمين، الفواتير) قادمة في المرحلة الثانية."
            : "Customer & corporate accounts — order history, saved addresses, recipient lists, invoices and reorder — arrive in Phase 2. Guest checkout is always available."}
        </p>
        <button className="btn btn-outline mt-6 text-ink" disabled>
          {t("magicLink")}
        </button>
      </section>
    </Container>
  );
}
