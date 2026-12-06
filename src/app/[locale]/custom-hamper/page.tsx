import { getTranslations, setRequestLocale } from "next-intl/server";
import { Banner } from "@/components/ui/Banner";
import { bannerLinks } from "@/lib/shop-links";
import { Container } from "@/components/ui/Section";
import { HamperEnquiryForm } from "@/components/custom/HamperEnquiryForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return locale === "ar" ? { title: "سلة هدايا مخصّصة" } : { title: "Custom Hampers UAE — Bespoke & Branded", description: "Build a bespoke hamper for one recipient or hundreds — your contents, colours and logo." };
}

export default async function CustomHamperPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ar = locale === "ar";
  const t = await getTranslations();
  return (
    <>
      <Banner title={ar ? "صمّم سلّتك" : "Build a bespoke hamper"} links={bannerLinks("hampers", t as never, "custom")} />
      <Container className="py-12 sm:py-16">
        <HamperEnquiryForm />
      </Container>
    </>
  );
}
