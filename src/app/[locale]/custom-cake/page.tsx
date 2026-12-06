import { getTranslations, setRequestLocale } from "next-intl/server";
import { cakeConfig } from "@/lib/cake";
import { pick } from "@/lib/catalog";
import { formatAED } from "@/lib/money";
import { Banner } from "@/components/ui/Banner";
import { bannerLinks } from "@/lib/shop-links";
import { Container } from "@/components/ui/Section";
import { CakeEnquiryForm } from "@/components/custom/CakeEnquiryForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return locale === "ar" ? { title: "كيك مخصّص في دبي" } : { title: "Custom Cakes Dubai — Design Your Cake", description: "Design your dream cake, see it take shape and get a starting price. Our baker confirms every detail with you on WhatsApp." };
}

export default async function CustomCakePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const cfg = await cakeConfig();
  const { q } = await searchParams;
  const ar = locale === "ar";
  const t = await getTranslations();
  return (
    <>
      <Banner title={ar ? "صمّم كيكتك" : "Design your cake"} links={bannerLinks("cakes", t as never, "custom")} />
      <Container className="py-12 sm:py-16">
        <CakeEnquiryForm
          prefill={q}
          cfg={{
            flavours: cfg.flavours.map((f) => ({ slug: f.slug, name: pick(f, "name", locale), extra: `${formatAED(f.pricePerKgFils, locale)}/kg` })),
            fillings: cfg.fillings.filter((f) => f.kind === "filling").map((f) => ({ slug: f.slug, name: pick(f, "name", locale), extra: f.priceFils ? `+${formatAED(f.priceFils, locale)}` : undefined })),
            finishes: cfg.fillings.filter((f) => f.kind === "finish").map((f) => ({ slug: f.slug, name: pick(f, "name", locale), extra: f.priceFils ? `+${formatAED(f.priceFils, locale)}` : undefined })),
            sizes: cfg.sizes.map((z) => ({ slug: z.slug, name: z.label, servings: z.servings })),
            addons: cfg.addons.map((a) => ({ slug: a.slug, name: pick(a, "name", locale), extra: formatAED(a.priceFils, locale), priceFils: a.priceFils })),
          }}
        />
        <p className="mt-10 text-center text-xs text-muted">{ar ? "الأسعار والنكهات تجريبية — يُحدّثها الفريق من لوحة الإدارة." : "Flavours and prices shown are sample configuration — managed in Admin → Custom cakes."}</p>
      </Container>
    </>
  );
}
