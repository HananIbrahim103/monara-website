import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { activeBanner, listProducts, pick, type NavProduct, type ProductCardData } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { storage } from "@/lib/storage";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Carousel } from "@/components/ui/Carousel";
import { Reveal } from "@/components/ui/Reveal";
import { ProductCard } from "@/components/product/ProductCard";
import { CorporateMoments, type Moment } from "@/components/home/CorporateMoments";

export const dynamic = "force-dynamic";

/** Full-resolution original (for wide crops), falling back to the 4:5 rendition. */
async function originalImage(where: object) {
  const img = await db.productImage.findFirst({
    where: { status: "approved", url4x5: { not: null }, product: { status: "active", ...where } },
    orderBy: [{ isPrimary: "desc" }, { score: "desc" }],
    select: { storageKey: true, url4x5: true },
  });
  if (!img) return null;
  return img.storageKey ? storage().publicUrl(img.storageKey) : img.url4x5;
}

/** Round-robin by product type so best sellers show cakes, hampers, flowers and bundles side by side. */
function interleave(cards: ProductCardData[]) {
  const groups = new Map<string, ProductCardData[]>();
  for (const c of cards) groups.set(c.type, [...(groups.get(c.type) ?? []), c]);
  const order = ["cake", "hamper", "flowers", "chocolate", "bundle"].filter((k) => groups.has(k));
  for (const k of groups.keys()) if (!order.includes(k)) order.push(k);
  const out: ProductCardData[] = [];
  while (out.length < cards.length) for (const k of order) { const next = groups.get(k)?.shift(); if (next) out.push(next); }
  return out;
}

const slim = (cards: ProductCardData[]): NavProduct[] =>
  cards.filter((c) => c.image).map((c) => ({ slug: c.slug, name: c.name, image: c.image!.url, priceFils: c.priceFils, fromPrice: c.fromPrice }));

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const settings = await getSettings();

  const [bestSellers, banner, collections, catImgs, corporateFallback, testimonials] = await Promise.all([
    listProducts({ flags: "bestSeller", limit: 24 }, locale),
    activeBanner(),
    db.collection.findMany({ where: { corporate: true }, orderBy: { sortOrder: "asc" }, take: 7 }),
    Promise.all(
      [
        { slug: "flowers", where: { slug: "blush-hydrangea-bouquet" } },
        { slug: "cakes", where: { slug: "crimson-ribbon-cake" } },
        { slug: "hampers", where: { type: "hamper" as const, bestSeller: true } },
        { slug: "bundles", where: { slug: "red-roses-truffles-set" } },
        { slug: "chocolates", where: { type: "chocolate" as const, bestSeller: true } },
      ].map(async (c) => ({ slug: c.slug, img: await originalImage(c.where) })),
    ),
    listProducts({ audience: "corporate", types: ["hamper"], limit: 6 }, locale),
    db.testimonial.findMany({ where: settings.features.demoMode ? {} : { approved: true, isPlaceholder: false }, orderBy: { sortOrder: "asc" } }),
  ]);

  const moments: Moment[] = await Promise.all(
    collections.map(async (c) => {
      const own = slim(await listProducts({ collection: c.slug, limit: 6 }, locale));
      return { slug: c.slug, name: pick(c, "name", locale), products: own.length ? own : slim(corporateFallback), curated: !own.length };
    }),
  );

  const steps = [1, 2, 3, 4, 5].map((n) => ({ n, title: t(`home.step${n}` as never), text: t(`home.step${n}d` as never) }));

  return (
    <>
      {/* ── Hero (full-bleed photograph; the header sits transparently on top) ── */}
      <section className="on-dark relative h-[100svh] min-h-[560px] overflow-hidden bg-olive-900">
        <Image src="/images/hero.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/0" aria-hidden />
        <div className="absolute inset-x-0 bottom-[12%] px-4 text-center">
          <h1 className="reveal font-display text-[2.6rem] leading-[1.05] !text-white drop-shadow-[0_2px_18px_rgba(0,0,0,.35)] sm:text-6xl lg:text-[4.4rem]">{t("home.heroTagline")}</h1>
          <Link href="#explore" className="btn btn-light reveal mt-8 !min-h-[46px] !px-8 !text-[0.72rem] !tracking-[0.18em]">
            {t("home.exploreNow")}
          </Link>
        </div>
      </section>

      {/* ── Shop by category (equal tiles, centred) ── */}
      <section id="explore" className="scroll-mt-[var(--header-h)] py-16 sm:py-24">
        <Container>
          <SectionHeading title={t("home.shopByCategory")} />
          <div className="flex flex-wrap justify-center gap-4">
            {catImgs.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.06} className="w-full sm:w-[calc((100%-2rem)/3)]">
                <Link href={`/${c.slug}`} className="group relative block aspect-[2.17/1] overflow-hidden rounded-lg bg-olive-800">
                  {c.img && (
                    <Image src={c.img} alt="" fill sizes="(max-width:640px) 100vw, 420px" className={`object-cover ${c.slug === "bundles" ? "object-[50%_78%]" : "object-[50%_40%]"} transition duration-[1.6s] ease-[var(--ease-velvet)] group-hover:scale-[1.04]`} />
                  )}
                  <div className="absolute inset-0 bg-black/30 transition-colors duration-700 group-hover:bg-black/20" aria-hidden />
                  <span className="absolute inset-0 flex items-center justify-center text-center font-display text-3xl text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.4)] sm:text-2xl lg:text-4xl">
                    {t(`nav.${c.slug}` as never)}
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Seasonal occasion (full width) ── */}
      {banner && (
        <section className="on-dark relative overflow-hidden bg-olive-900">
          {banner.imageUrl && <Image src={banner.imageUrl} alt="" fill sizes="100vw" className="object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent rtl:bg-gradient-to-l" aria-hidden />
          <Container className="relative flex min-h-[440px] items-center py-20 sm:min-h-[560px]">
            <div className="max-w-xl">
              <p className="eyebrow text-brass-200">{t("nav.occasions")}</p>
              <h2 className="mt-4 text-4xl !text-logo-cream sm:text-6xl">{pick(banner, "title", locale)}</h2>
              <p className="mt-5 text-lg leading-relaxed text-logo-cream/90">{pick(banner, "subtitle", locale)}</p>
              {banner.ctaHref && (
                <Link href={banner.ctaHref} className="btn btn-cream mt-9">
                  {pick(banner, "ctaLabel", locale)}
                </Link>
              )}
            </div>
          </Container>
        </section>
      )}

      {/* ── Best sellers ── */}
      {bestSellers.length > 0 && (
        <section className="py-16 sm:py-24">
          <Container>
            <SectionHeading align="start" title={t("home.bestSellers")} />
            <Carousel label={t("home.bestSellers")}>
              {interleave(bestSellers).map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </Carousel>
          </Container>
        </section>
      )}

      {/* ── Corporate gifting (50 / 50) ── */}
      <CorporateMoments moments={moments} />

      {/* ── How corporate gifting works ── */}
      <section className="bg-cream-100 py-16 sm:py-24">
        <Container>
          <SectionHeading title={t("home.howItWorks")} />
          <ol className="grid gap-10 md:grid-cols-5 md:gap-6">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.08}>
                <li className="text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-olive-700 font-display text-2xl text-logo-cream">{s.n}</span>
                  <p className="mt-5 font-display text-2xl text-olive-800">{s.title}</p>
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

      {/* ── Custom cakes & bespoke hampers ── */}
      <section className="py-16 sm:py-24">
        <Container>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { cls: "velvet-plum", title: t("home.customCakeTitle"), text: t("home.customCakeText"), cta: t("home.customCakeCta"), href: "/custom-cake" },
              { cls: "velvet-olive", title: t("home.customBouquetTitle"), text: t("home.customBouquetText"), cta: t("home.customBouquetCta"), href: "/build-a-bouquet" },
              { cls: "velvet-plum", title: t("home.customHamperTitle"), text: t("home.customHamperText"), cta: t("home.customHamperCta"), href: "/custom-hamper" },
            ].map((b) => (
              <Reveal key={b.href} className="h-full">
                <div className={`${b.cls} on-dark flex h-full min-h-[340px] flex-col justify-end rounded-xl p-8`}>
                  <p className="eyebrow text-brass-200">{t("home.customTitle")}</p>
                  <h3 className="mt-3 text-3xl !text-logo-cream lg:text-4xl">{b.title}</h3>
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

      {/* ── Reviews ── */}
      {testimonials.length > 0 && (
        <section className="pt-4 pb-0 sm:pt-8">
          <Container>
            <SectionHeading title={t("home.reviewsTitle")} />
            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map((q) => (
                <figure key={q.id} className="relative rounded-xl border border-cream-300 bg-[#fffdf8] p-8">
                  {q.isPlaceholder && (
                    <span className="absolute -top-3 start-6 rounded-md bg-olive-700 px-3 py-1 text-[0.6rem] uppercase tracking-[0.16em] text-logo-cream">{t("home.placeholderLabel")}</span>
                  )}
                  <blockquote className="font-display text-xl leading-snug text-olive-900">“{pick(q, "quote", locale)}”</blockquote>
                  <figcaption className="mt-5 text-sm text-muted">
                    {q.author} · {q.role}, {q.company}
                  </figcaption>
                </figure>
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
