import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { listProducts, pick } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Ornament } from "@/components/brand/Wordmark";
import { Reveal } from "@/components/ui/Reveal";
import { Carousel } from "@/components/ui/Carousel";
import { ProductCard } from "@/components/product/ProductCard";
import { AskWhatsApp } from "@/components/site/Contact";
import { BuildingIcon, CheckIcon, GiftIcon, LeafIcon, ReceiptIcon, TruckIcon } from "@/components/ui/Icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return locale === "ar"
    ? { title: "هدايا الشركات في دبي والإمارات", description: "هدايا شركات فاخرة في الإمارات: سلال وزهور وكيك بهوية شركتك، مع فواتير ضريبية وتوصيل لعناوين متعددة." }
    : { title: "Corporate Gifts Dubai & UAE", description: "Luxury corporate gifting in the UAE: branded hampers, flowers and cakes with tax invoices, PO support and multi-address delivery." };
}

export default async function CorporatePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const s = await getSettings();
  const [collections, faqs, featured, cases] = await Promise.all([
    db.collection.findMany({ where: { corporate: true }, orderBy: { sortOrder: "asc" } }),
    db.faq.findMany({ where: { group: "procurement" }, orderBy: { sortOrder: "asc" } }),
    listProducts({ audience: "corporate", flags: "featured", limit: 10 }, locale),
    db.caseStudy.findMany({ where: { approved: true, isPlaceholder: false } }),
  ]);
  const colImgs = await Promise.all(
    collections.map((c) =>
      db.productImage.findFirst({
        where: { status: "approved", product: { status: "active", collections: { some: { collectionId: c.id } } } },
        orderBy: [{ isPrimary: "desc" }, { score: "desc" }],
        select: { url4x5: true },
      }),
    ),
  );
  const moq = t.raw("corporate.moq") as [string, string][];
  const delivery = t.raw("corporate.deliveryOptions") as [string, string][];
  const branding = t.raw("corporate.branding") as string[];
  const procurement = t.raw("corporate.procurement") as string[];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: pick(f, "question", locale), acceptedAnswer: { "@type": "Answer", text: pick(f, "answer", locale) } })) };

  return (
    <>
      <section className="velvet-olive on-dark">
        <Container className="grid items-center gap-10 py-20 lg:grid-cols-[1.2fr_1fr] lg:py-28">
          <div>
            <p className="eyebrow text-brass-200">{t("corporate.eyebrow")}</p>
            <h1 className="mt-5 text-[2.6rem] leading-[1.05] !text-logo-cream sm:text-6xl">{t("corporate.title")}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-logo-cream/85">{t("corporate.lead")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/corporate/quote" className="btn btn-cream">
                {t("nav.requestQuote")}
              </Link>
              <AskWhatsApp className="btn btn-outline text-logo-cream" label={t("contact.corporateDesk")} />
            </div>
            <p className="mt-6 text-sm text-logo-cream/70">{s.contact.serviceArea}</p>
          </div>
          <ul className="grid gap-3 text-logo-cream">
            {[
              [ReceiptIcon, procurement[1]],
              [TruckIcon, delivery[2][0]],
              [GiftIcon, branding[0]],
              [BuildingIcon, procurement[4]],
            ].map(([Icon, label], i) => {
              const I = Icon as typeof ReceiptIcon;
              return (
                <li key={i} className="flex items-center gap-4 rounded-2xl border border-logo-cream/20 bg-olive-900/30 p-5 backdrop-blur-sm">
                  <I size={24} className="text-brass-200" /> <span className="font-display text-xl">{label as string}</span>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading eyebrow={t("nav.byUseCase")} title={t("corporate.collections")} />
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {collections.map((c, i) => (
              <Reveal key={c.id} delay={(i % 4) * 0.06}>
                <Link href={`/collections/${c.slug}`} className="group block">
                  <div className="zoom-img relative aspect-[4/5] overflow-hidden rounded-t-full bg-cream-100">
                    {colImgs[i]?.url4x5 ? <Image src={colImgs[i]!.url4x5!} alt="" fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover" /> : <div className="velvet-plum absolute inset-0" />}
                  </div>
                  <p className="mt-4 font-display text-2xl text-plum-700">{pick(c, "name", locale)}</p>
                  <p className="mt-1 text-sm text-muted">{pick(c, "description", locale)}</p>
                </Link>
              </Reveal>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap justify-center gap-2">
            <span className="eyebrow me-2 self-center text-muted">{t("corporate.budgetTiers")}</span>
            {["u150", "150-300", "300-600", "600-1500", "vip"].map((b) => (
              <Link key={b} href={`/hampers?budget=${b}&audience=corporate`} className="rounded-full border border-cream-300 px-4 py-2 text-sm hover:border-brass-500">
                {t(`category.budgets.${b}`)}
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {featured.length > 0 && (
        <section className="pb-20">
          <Container>
            <SectionHeading align="start" title={t("home.bestSellers")} />
            <Carousel label="Corporate favourites">
              {featured.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </Carousel>
          </Container>
        </section>
      )}

      <section className="paper border-y border-cream-200 py-20">
        <Container className="grid gap-14 lg:grid-cols-2">
          <div id="moq">
            <h2 className="text-4xl">{t("corporate.moqTitle")}</h2>
            <Ornament className="mt-4 h-3 w-24 text-brass-500" />
            <dl className="mt-8 divide-y divide-cream-300 border-y border-cream-300">
              {moq.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-4">
                  <dt className="font-display text-xl text-plum-700">{k}</dt>
                  <dd className="text-end text-sm text-muted">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted">{t("corporate.moqNote")}</p>
          </div>
          <div id="branding">
            <h2 className="text-4xl">{t("corporate.brandingTitle")}</h2>
            <Ornament className="mt-4 h-3 w-24 text-brass-500" />
            <ul className="mt-8 grid grid-cols-2 gap-3">
              {branding.map((b, i) => (
                <li key={b} className={`flex aspect-[5/3] flex-col justify-end rounded-2xl p-4 ${i % 3 === 0 ? "velvet-plum" : i % 3 === 1 ? "velvet-olive" : "bg-cream-200"}`}>
                  <span className={`font-display text-lg ${i % 3 === 2 ? "text-plum-700" : "!text-logo-cream"}`}>{b}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Visual examples are placeholders — replace with photography of real branded work.</p>
          </div>
        </Container>
      </section>

      <section className="py-20" id="delivery">
        <Container>
          <SectionHeading title={t("corporate.deliveryTitle")} />
          <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-5">
            {delivery.map(([title, text]) => (
              <div key={title} className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
                <TruckIcon className="text-brass-600" />
                <p className="mt-4 font-display text-xl text-plum-700">{title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="velvet-plum on-dark py-20" id="procurement">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl !text-logo-cream">{t("corporate.procurementTitle")}</h2>
            <ul className="mt-8 grid gap-3 text-logo-cream/90">
              {procurement.map((p) => (
                <li key={p} className="flex items-center gap-3">
                  <CheckIcon size={18} className="text-brass-200" /> {p}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-logo-cream/70">{t("corporate.taxNote")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/corporate/quote" className="btn btn-cream">
                {t("nav.requestQuote")}
              </Link>
              <Link href="/corporate/quote?source=sample_request" className="btn btn-outline text-logo-cream">
                {t("corporate.sample")}
              </Link>
              <a href="/api/catalogue.pdf" className="btn btn-outline text-logo-cream">
                {t("corporate.catalogue")}
              </a>
            </div>
          </div>
          <div>
            <h2 className="text-3xl !text-logo-cream">{t("corporate.faqTitle")}</h2>
            <div className="mt-6 divide-y divide-logo-cream/15 border-y border-logo-cream/15">
              {faqs.map((f) => (
                <details key={f.id} className="group py-4">
                  <summary className="flex cursor-pointer list-none justify-between gap-4 font-display text-lg text-logo-cream">
                    {pick(f, "question", locale)} <span className="text-brass-200 transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-logo-cream/80">{pick(f, "answer", locale)}</p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section className="py-20">
        <Container className="text-center">
          <SectionHeading title={t("corporate.caseStudies")} />
          {cases.length ? null : <p className="text-muted">{t("corporate.caseStudiesEmpty")}</p>}
          <div className="mt-10 flex justify-center gap-3">
            <LeafIcon className="text-olive-700" />
            <Link href="/policies/sustainability" className="text-sm text-plum-700 underline underline-offset-4">
              {t("nav.sustainability")}
            </Link>
          </div>
        </Container>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    </>
  );
}
