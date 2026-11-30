import { getTranslations, setRequestLocale } from "next-intl/server";
import { listProducts } from "@/lib/catalog";
import { Container, SectionHeading } from "@/components/ui/Section";
import { CartView } from "@/components/cart/CartView";
import { ProductCard } from "@/components/product/ProductCard";

export const metadata = { title: "Basket", robots: { index: false } };

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("cart");
  const recs = await listProducts({ types: ["addon", "cake"], limit: 3 }, locale);
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="mb-10 text-5xl">{t("title")}</h1>
      <CartView
        recommendations={
          recs.length > 0 && (
            <>
              <SectionHeading align="start" title={t("recommend")} />
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                {recs.map((r) => (
                  <ProductCard key={r.id} p={r} sizes="200px" />
                ))}
              </div>
            </>
          )
        }
      />
    </Container>
  );
}
