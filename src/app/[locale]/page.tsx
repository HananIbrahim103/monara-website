import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { activeBanner, listProducts, pick } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Carousel } from "@/components/ui/Carousel";
import { Reveal } from "@/components/ui/Reveal";
import { ProductCard } from "@/components/product/ProductCard";
import { Ornament } from "@/components/brand/Wordmark";
import { BuildingIcon, ChevronIcon, ReceiptIcon, ShieldIcon, SparkIcon, TruckIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { ConciergeTeaser } from "@/components/home/ConciergeTeaser";

export const dynamic = "force-dynamic";

async function primaryImage(where: object) {
  const img = await db.productImage.findFirst({
    where: { status: "approved", url4x5: { not: null }, product: { status: "active", ...where } },
    orderBy: [{ isPrimary: "desc" }, { score: "desc" }],
    select: { url4x5: true, alt: true },
  });
  return img?.url4x5 ?? null;
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const settings = await getSettings();

  const [bestSellers, newArrivals, banner, dubai, collections, heroMain, heroFlower, catImgs, gallery, testimonials] = await Promise.all([
    listProducts({ flags: "bestSeller", limit: 10 }, locale),
    listProducts({ flags: "newArrival", sort: "new", limit: 10 }, locale),
    activeBanner(),
    db.deliveryZone.findUnique({ where: { emirate: "dubai" } }),
    db.collection.findMany({ where: { corporate: true }, orderBy: { sortOrder: "asc" }, take: 7 }),
    primaryImage({ slug: "orchid-pearl-mirror-tray" }),
    primaryImage({ source: "june_flowers", bestSeller: true }),
    Promise.all(
      [
        { slug: "hampers", where: { type: "hamper" as const, bestSeller: true } },
        { slug: "flowers", where: { type: "flowers" as const } },
        { slug: "cakes", where: { type: "cake" as const } },
        { slug: "bundles", where: { type: "bundle" as const } },
      ].map(async (c) => ({ slug: c.slug, img: await primaryImage(c.where) })),
    ),
    db.productImage.findMany({
      where: { status: "approved", source: "monarch_upload", product: { status: "active" } },
      orderBy: { score: "desc" },
      take: 6,
      select: { url1x1: true, alt: true, product: { select: { slug: true } } },
    }),
    db.testimonial.findMany({ where: settings.features.demoMode ? {} : { approved: true, isPlaceholder: false }, orderBy: { sortOrder: "asc" } }),
  ]);

  const collectionImgs = await Promise.all(collections.map((c) => primaryImage({ collections: { some: { collectionId: c.id } } })));
  const showSameDay = dubai?.sameDayCutoff && (!dubai.isPlaceholder || settings.features.demoMode);

  const trust = [
    { icon: SparkIcon, label: t("home.trustUae") },
    { icon: ShieldIcon, label: t("home.trustSecure") },
    { icon: ReceiptIcon, label: t("home.trustInvoice") },
    { icon: TruckIcon, label: t("home.trustTracking") },
    { icon: BuildingIcon, label: t("home.trustAccounts") },
    { icon: WhatsAppIcon, label: t("home.trustWhatsapp") },
  ];

  const steps = [1, 2, 3, 4, 5].map((n) => ({ n, title: t(`home.step${n}` as never), text: t(`home.step${n}d` as never) }));

  return (
    <>
      {/* ── Hero ── */}
      <section className="velvet-plum on-dark relative overflow-hidden">
        <div className="pointer-events-none absolute -end-40 -top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(232,196,189,.22),transparent_65%)] blur-2xl" aria-hidden />
        <Container className="relative grid min-h-[calc(100svh-var(--header-h))] items-center gap-12 py-16 lg:grid-cols-[1.08fr_1fr] lg:py-20">
          <div className="reveal max-w-2xl">
            <p className="eyebrow text-brass-200">{t("home.heroEyebrow")}</p>
            <h1 className="mt-6 text-[2.75rem] leading-[1.02] !text-logo-cream sm:text-[3.6rem] lg:text-[4.3rem]">{t("home.heroTitle")}</h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-logo-cream/85">{t("home.heroSubtitle")}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href="/corporate/quote" className="btn btn-cream">
                {t("home.heroPrimary")}
              </Link>
              <Link href="/collections/client-appreciation" className="btn btn-outline text-logo-cream">
                {t("home.heroSecondary")}
              </Link>
            </div>
            <Link href="/occasions" className="mt-7 inline-flex items-center gap-1 text-sm text-logo-cream/80 underline decoration-brass-300/60 underline-offset-[6px] hover:text-logo-cream">
              {t("home.heroTertiary")} <ChevronIcon size={14} className="rtl:rotate-180" />
            </Link>
          </div>
          <div className="relative mx-auto hidden h-[560px] w-full max-w-[520px] sm:block">
            {heroMain && (
              <div className="absolute end-0 top-0 h-[480px] w-[360px] overflow-hidden rounded-t-full border border-brass-300/40 shadow-[0_50px_90px_-40px_rgba(0,0,0,.8)]">
                <Image src={heroMain} alt="" fill priority sizes="360px" className="object-cover" />
              </div>
            )}
            {heroFlower && (
              <div className="absolute bottom-0 start-0 h-[300px] w-[230px] overflow-hidden rounded-t-full border-[6px] border-plum-700 shadow-2xl">
                <Image src={heroFlower} alt="" fill sizes="230px" className="object-cover" />
              </div>
            )}
            <Ornament className="absolute bottom-6 end-10 h-3 w-28 text-brass-300/70" />
          </div>
        </Container>
      </section>

      {/* ── Trust strip ── */}
      <section aria-label="Why Monarch" className="border-b border-cream-200 bg-cream-50">
        <Container className="py-6">
          <ul className="no-scrollbar flex gap-8 overflow-x-auto text-[0.8rem] uppercase tracking-[0.14em] text-olive-800 lg:justify-between">
            {trust.map(({ icon: Icon, label }) => (
              <li key={label} className="flex shrink-0 items-center gap-2.5">
                <Icon size={18} className="text-brass-600" /> {label}
              </li>
            ))}
          </ul>
          {showSameDay && (
            <p className="mt-4 text-center text-sm text-muted">
              {t("home.sameDay", { emirate: t("emirates.dubai"), cutoff: dubai!.sameDayCutoff! })}
              {dubai!.isPlaceholder && <span className="ms-2 rounded-full bg-cream-200 px-2 py-0.5 text-[0.65rem] uppercase tracking-wider">{t("home.sampleNote")}</span>}
            </p>
          )}
        </Container>
      </section>

      {/* ── Shop by category ── */}
      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading eyebrow={t("meta.tagline")} title={t("home.shopByCategory")} lead={t("home.shopByCategoryLead")} />
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {catImgs.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.08}>
                <Link href={`/${c.slug}`} className="group block text-center">
                  <div className="zoom-img relative aspect-[4/5] overflow-hidden rounded-t-full bg-cream-100">
                    {c.img && <Image src={c.img} alt="" fill sizes="(max-width:1024px) 50vw, 25vw" className="object-cover" />}
                    <div className="absolute inset-0 rounded-t-full ring-1 ring-inset ring-brass-500/30" />
                  </div>
                  <p className="mt-5 font-display text-2xl text-plum-700 sm:text-[1.7rem]">{t(`nav.${c.slug}` as never)}</p>
                  <span className="mt-1 inline-block text-[0.7rem] uppercase tracking-[0.2em] text-brass-600 opacity-80 transition group-hover:opacity-100">
                    {t("home.viewAll")} <span className="flip-rtl">→</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Corporate spotlight ── */}
      <section className="velvet-olive on-dark py-20 sm:py-28">
        <Container>
          <SectionHeading dark eyebrow={t("corporate.eyebrow")} title={t("home.corporateSpotlight")} lead={t("home.corporateSpotlightLead")} />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
            {collections.map((c, i) => (
              <Reveal key={c.id} delay={i * 0.05} className={i === 0 ? "col-span-2 row-span-2" : ""}>
                <Link href={`/collections/${c.slug}`} className="group relative block h-full min-h-[180px] overflow-hidden rounded-2xl bg-olive-900">
                  {collectionImgs[i] ? (
                    <Image src={collectionImgs[i]!} alt="" fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover opacity-70 transition duration-[1.6s] group-hover:scale-105 group-hover:opacity-80" />
                  ) : (
                    <div className="velvet-plum absolute inset-0 opacity-90 transition duration-700 group-hover:opacity-100" aria-hidden>
                      <Ornament className="absolute end-5 top-6 h-3 w-20 text-brass-300/60" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-olive-900/90 via-olive-900/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <p className={`font-display !text-logo-cream ${i === 0 ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl"}`}>{pick(c, "name", locale)}</p>
                    {i === 0 && <p className="mt-2 max-w-sm text-sm text-logo-cream/80">{pick(c, "description", locale)}</p>}
                  </div>
                </Link>
              </Reveal>
            ))}
            <Reveal delay={0.4}>
              <Link href="/corporate" className="flex h-full min-h-[180px] flex-col justify-between rounded-2xl border border-logo-cream/30 p-5 text-logo-cream transition hover:bg-logo-cream/5">
                <BuildingIcon size={26} className="text-brass-200" />
                <span className="font-display text-2xl !text-logo-cream">
                  {t("nav.corporate")} <span aria-hidden className="flip-rtl">→</span>
                </span>
              </Link>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* ── How it works ── */}
      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading eyebrow={t("corporate.eyebrow")} title={t("home.howItWorks")} />
          <ol className="relative grid gap-10 md:grid-cols-5 md:gap-6">
            <div className="hairline absolute inset-x-[10%] top-7 hidden md:block" aria-hidden />
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.1}>
                <li className="relative text-center">
                  <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-brass-500/60 bg-cream-50 font-display text-2xl text-plum-700">{s.n}</span>
                  <p className="mt-5 font-display text-2xl">{s.title}</p>
                  <p className="mx-auto mt-2 max-w-[16rem] text-sm leading-relaxed text-muted">{s.text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          <div className="mt-14 text-center">
            <Link href="/corporate/quote" className="btn btn-primary">
              {t("home.heroPrimary")}
            </Link>
          </div>
        </Container>
      </section>

      {/* ── Custom band ── */}
      <section className="pb-20 sm:pb-28">
        <Container>
          <div className="grid gap-5 md:grid-cols-2">
            {[
              { cls: "velvet-plum", title: t("home.customCakeTitle"), text: t("home.customCakeText"), cta: t("home.customCakeCta"), href: "/custom-cake" },
              { cls: "velvet-olive", title: t("home.customHamperTitle"), text: t("home.customHamperText"), cta: t("home.customHamperCta"), href: "/custom-hamper" },
            ].map((b) => (
              <Reveal key={b.href}>
                <div className={`${b.cls} on-dark flex min-h-[340px] flex-col justify-end rounded-[28px] p-8 sm:p-12`}>
                  <p className="eyebrow text-brass-200">{t("home.customTitle")}</p>
                  <h3 className="mt-3 text-4xl !text-logo-cream sm:text-5xl">{b.title}</h3>
                  <p className="mt-4 max-w-md text-logo-cream/85">{b.text}</p>
                  <Link href={b.href} className="btn btn-cream mt-8 self-start">
                    {b.cta}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Best sellers / New arrivals ── */}
      {[
        { title: t("home.bestSellers"), items: bestSellers, href: "/hampers?sort=featured" },
        { title: t("home.newArrivals"), items: newArrivals, href: "/flowers?sort=new" },
      ].map(
        (row) =>
          row.items.length > 0 && (
            <section key={row.title} className="pb-20 sm:pb-24">
              <Container>
                <SectionHeading
                  align="start"
                  title={row.title}
                  action={
                    <Link href={row.href} className="text-xs uppercase tracking-[0.2em] text-plum-700 underline-offset-4 hover:underline">
                      {t("home.viewAll")}
                    </Link>
                  }
                />
                <Carousel label={row.title}>
                  {row.items.map((p) => (
                    <ProductCard key={p.id} p={p} />
                  ))}
                </Carousel>
              </Container>
            </section>
          ),
      )}

      {/* ── Concierge teaser ── */}
      <ConciergeTeaser name={settings.features.conciergeName} />

      {/* ── Testimonials ── */}
      {testimonials.length > 0 && (
        <section className="py-20 sm:py-28">
          <Container>
            <SectionHeading title={t("home.testimonials")} />
            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map((q) => (
                <figure key={q.id} className="relative rounded-2xl border border-dashed border-brass-500/50 bg-cream-100/60 p-8">
                  {q.isPlaceholder && (
                    <span className="absolute -top-3 start-6 rounded-full bg-brass-600 px-3 py-1 text-[0.6rem] uppercase tracking-[0.16em] text-logo-cream">{t("home.placeholderLabel")}</span>
                  )}
                  <blockquote className="font-display text-xl leading-snug text-plum-700">“{pick(q, "quote", locale)}”</blockquote>
                  <figcaption className="mt-5 text-sm text-muted">
                    {q.author} · {q.role}, {q.company}
                  </figcaption>
                </figure>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* ── Seasonal campaign ── */}
      {banner && (
        <section className="pb-20 sm:pb-28">
          <Container>
            <div className="relative overflow-hidden rounded-[28px] bg-plum-950">
              {banner.imageUrl && <Image src={banner.imageUrl} alt="" fill sizes="100vw" className="object-cover opacity-75" />}
              <div className="absolute inset-0 bg-gradient-to-r from-plum-950/90 via-plum-950/50 to-transparent rtl:bg-gradient-to-l" />
              <div className="relative max-w-xl p-8 py-20 sm:p-14 sm:py-24">
                <p className="eyebrow text-brass-200">{t("nav.occasions")}</p>
                <h2 className="mt-4 text-4xl !text-logo-cream sm:text-5xl">{pick(banner, "title", locale)}</h2>
                <p className="mt-4 text-logo-cream/85">{pick(banner, "subtitle", locale)}</p>
                {banner.ctaHref && (
                  <Link href={banner.ctaHref} className="btn btn-cream mt-8">
                    {pick(banner, "ctaLabel", locale)}
                  </Link>
                )}
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* ── Gallery strip ── */}
      {gallery.length > 0 && (
        <section className="pb-8">
          <Container>
            <p className="eyebrow mb-6 text-center text-brass-600">{t("home.galleryTitle")}</p>
          </Container>
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-2 sm:grid sm:grid-cols-6 sm:overflow-visible">
            {gallery.map((g, i) =>
              g.url1x1 ? (
                <Link key={i} href={`/product/${g.product.slug}`} className="zoom-img relative aspect-square w-40 shrink-0 overflow-hidden rounded-lg sm:w-auto">
                  <Image src={g.url1x1} alt={g.alt ?? ""} fill sizes="(max-width:640px) 160px, 17vw" className="object-cover" />
                </Link>
              ) : null,
            )}
          </div>
        </section>
      )}
    </>
  );
}
