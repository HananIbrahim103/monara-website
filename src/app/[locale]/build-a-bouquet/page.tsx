import { getTranslations, setRequestLocale } from "next-intl/server";
import { Banner } from "@/components/ui/Banner";
import { bannerLinks } from "@/lib/shop-links";
import { Container } from "@/components/ui/Section";
import { BouquetBuilder } from "@/components/custom/BouquetBuilder";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return locale === "ar"
    ? { title: "صمّم باقتك" }
    : { title: "Build Your Own Bouquet — Dubai Flower Delivery", description: "Choose your flowers stem by stem, watch your bouquet come to life, and add a card with the meaning of every flower." };
}

export default async function BuildABouquetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ar = locale === "ar";
  const t = await getTranslations();
  return (
    <>
      <Banner title={ar ? "صمّم باقتك" : "Build a bouquet"} links={bannerLinks("flowers", t as never, "custom")} />
      <Container className="py-12 sm:py-16">
        <BouquetBuilder />
      </Container>
    </>
  );
}
