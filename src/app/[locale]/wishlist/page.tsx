import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/ui/Section";
import { WishlistGrid } from "@/components/product/WishlistGrid";

export const metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("wishlist");
  return (
    <Container className="py-14 sm:py-20">
      <h1 className="text-5xl">{t("title")}</h1>
      <p className="mt-3 text-sm text-muted">{t("note")}</p>
      <Suspense>
        <WishlistGrid />
      </Suspense>
    </Container>
  );
}
