import { setRequestLocale } from "next-intl/server";
import { cakeConfig } from "@/lib/cake";
import { pick } from "@/lib/catalog";
import { formatAED } from "@/lib/money";
import { Container } from "@/components/ui/Section";
import { Ornament } from "@/components/brand/Wordmark";
import { CakeEnquiryForm } from "@/components/custom/CakeEnquiryForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return locale === "ar" ? { title: "كيك مخصّص في دبي" } : { title: "Custom Cakes Dubai — Design Your Cake", description: "Describe your dream cake, share inspiration and receive an instant estimate. Our cake maker confirms every detail with you." };
}

export default async function CustomCakePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const cfg = await cakeConfig();
  const { q } = await searchParams;
  const ar = locale === "ar";
  return (
    <>
      <section className="velvet-plum on-dark">
        <Container className="py-16 text-center sm:py-20">
          <p className="eyebrow text-brass-200">{ar ? "طلب مخصّص" : "Custom order"}</p>
          <h1 className="mt-4 text-5xl !text-logo-cream sm:text-6xl">{ar ? "صمّم كيكتك" : "Design your cake"}</h1>
          <Ornament className="mx-auto mt-5 h-3 w-28 text-brass-300" />
          <p className="mx-auto mt-5 max-w-xl text-logo-cream/85">
            {ar ? "صفها، شاركنا الإلهام، واحصل على تقدير فوري. يتواصل صانع الكيك معك عبر واتساب." : "Describe it, share inspiration and see an instant estimate. Our cake maker will continue the conversation with you on WhatsApp."}
          </p>
        </Container>
      </section>
      <Container className="py-12 sm:py-16">
        <CakeEnquiryForm
          prefill={q}
          cfg={{
            flavours: cfg.flavours.map((f) => ({ slug: f.slug, name: pick(f, "name", locale), extra: `${formatAED(f.pricePerKgFils, locale)}/kg` })),
            fillings: cfg.fillings.filter((f) => f.kind === "filling").map((f) => ({ slug: f.slug, name: pick(f, "name", locale), extra: f.priceFils ? `+${formatAED(f.priceFils, locale)}` : undefined })),
            finishes: cfg.fillings.filter((f) => f.kind === "finish").map((f) => ({ slug: f.slug, name: pick(f, "name", locale), extra: f.priceFils ? `+${formatAED(f.priceFils, locale)}` : undefined })),
            sizes: cfg.sizes.map((z) => ({ slug: z.slug, name: z.label, servings: z.servings })),
            addons: cfg.addons.map((a) => ({ slug: a.slug, name: pick(a, "name", locale), extra: formatAED(a.priceFils, locale) })),
          }}
        />
        <p className="mt-10 text-center text-xs text-muted">{ar ? "الأسعار والنكهات تجريبية — يُحدّثها الفريق من لوحة الإدارة." : "Flavours and prices shown are sample configuration — managed in Admin → Custom cakes."}</p>
      </Container>
    </>
  );
}
