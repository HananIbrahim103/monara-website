import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { completeTheLook, getProduct, pick, relatedProducts } from "@/lib/catalog";
import { addonGroup, cakeSpec, groupsFor } from "@/lib/cake-addons";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/contact";
import { getSettings } from "@/lib/settings";
import { Breadcrumbs, Container, SectionHeading } from "@/components/ui/Section";
import { Gallery } from "@/components/product/Gallery";
import { PurchasePanel } from "@/components/product/PurchasePanel";
import { DeliveryBlock } from "@/components/product/DeliveryBlock";
import { ProductCard } from "@/components/product/ProductCard";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { Carousel } from "@/components/ui/Carousel";
import { SetContactContext } from "@/components/site/SiteProvider";
import type { TierPrice } from "@/lib/pricing";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  const title = p.seoTitle && locale === "en" ? p.seoTitle : pick(p, "name", locale);
  const img = p.images[0]?.url4x5;
  return {
    title: { absolute: title.includes("Monàra") ? title : `${title} · Monàra` },
    description: p.seoDescription ?? pick(p, "shortDescription", locale),
    alternates: { canonical: locale === "en" ? `/product/${slug}` : `/ar/product/${slug}`, languages: { en: `/product/${slug}`, ar: `/ar/product/${slug}` } },
    openGraph: img ? { images: [{ url: img, width: 1200, height: 1500 }] } : undefined,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const p = await getProduct(slug);
  if (!p) notFound();
  const t = await getTranslations();
  const settings = await getSettings();
  const [related, complete] = await Promise.all([relatedProducts(p, locale), completeTheLook(p, locale)]);

  const name = pick(p, "name", locale);
  const squarePhotos = ["cake", "flowers", "bundle"].includes(p.type); // these photos are square; a tall crop would cut items off
  const spec = cakeSpec(p.personalisation);
  const addons = spec ? (await db.cakeAddon.findMany({ where: { active: true }, orderBy: { priceFils: "asc" } })).filter((a) => groupsFor(spec.customisable).includes(addonGroup(a.slug)!)) : [];
  const primaryCat = p.categories.map((c) => c.category).find((c) => !c.parentId) ?? p.categories[0]?.category;
  const subCat = p.categories.map((c) => c.category).find((c) => c.parentId);
  const inside = (p.whatsInside as { item: string; brand?: string; qty?: string }[] | null) ?? [];
  const reviews = p.reviews;
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const path = `/product/${slug}`;

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name,
        description: pick(p, "shortDescription", locale),
        sku: p.sku ?? p.id,
        image: p.images.map((i) => (i.url4x5!.startsWith("http") ? i.url4x5 : `${siteUrl()}${i.url4x5}`)),
        brand: { "@type": "Brand", name: "Monàra" },
        offers: {
          "@type": "Offer",
          priceCurrency: "AED",
          price: (p.variants[0]?.priceFils ?? p.priceFils) / 100,
          availability: p.availability === "unavailable" ? "https://schema.org/OutOfStock" : p.availability === "made_to_order" ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
          url: `${siteUrl()}${locale === "ar" ? "/ar" : ""}${path}`,
          areaServed: "AE",
        },
        ...(avg ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length } } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl() },
          ...(primaryCat ? [{ "@type": "ListItem", position: 2, name: primaryCat.name, item: `${siteUrl()}/${primaryCat.slug}` }] : []),
          { "@type": "ListItem", position: primaryCat ? 3 : 2, name },
        ],
      },
    ],
  };

  const H = ({ children }: { children: React.ReactNode }) => <h2 className="font-display text-2xl">{children}</h2>;

  return (
    <>
      <SetContactContext name={name} path={`${locale === "ar" ? "/ar" : ""}${path}`} />
      <Container className="pt-6 sm:pt-10">
        <Breadcrumbs
          items={[
            { href: locale === "ar" ? "/ar" : "/", label: t("product.breadcrumbHome") },
            ...(primaryCat ? [{ href: `${locale === "ar" ? "/ar" : ""}/${primaryCat.slug}`, label: pick(primaryCat, "name", locale) }] : []),
            ...(subCat && primaryCat ? [{ href: `${locale === "ar" ? "/ar" : ""}/${primaryCat.slug}/${subCat.slug}`, label: pick(subCat, "name", locale) }] : []),
            { label: name },
          ]}
        />
      </Container>
      <Container className="grid gap-10 py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-12">
        <Gallery square={squarePhotos} productId={p.id} name={name} images={p.images.map((i) => ({ url: (squarePhotos && i.url1x1) || i.url4x5!, alt: (locale === "ar" && i.altAr) || i.alt || name, attribution: i.source === "demo_openverse" ? i.attribution : null, isPlaceholder: i.isPlaceholder }))} />

        <div className="grid content-start gap-8">
          <div>
            {p.source === "june_flowers" && <p className="eyebrow mb-3 text-brass-600">{t("product.partnerNote")}</p>}
            <h1 className="text-[2.4rem] leading-[1.05] sm:text-5xl">{name}</h1>
            {avg && (
              <p className="mt-3 text-sm text-muted">
                {"★".repeat(Math.round(avg))}
                {"☆".repeat(5 - Math.round(avg))} · {reviews.length}
              </p>
            )}
            <p className="mt-4 text-[1.05rem] leading-relaxed text-muted">{pick(p, "shortDescription", locale)}</p>
          </div>

          <PurchasePanel
            p={{
              id: p.id,
              slug: p.slug,
              name,
              type: p.type,
              priceFils: p.priceFils,
              priceIsPlaceholder: p.priceIsPlaceholder,
              availability: p.availability,
              stockQty: p.stockQty,
              leadTimeHours: p.leadTimeHours,
              variants: p.variants.map((v) => ({ id: v.id, name: pick(v, "name", locale), priceFils: v.priceFils, availability: v.availability })),
              tiers: (p.tieredPricing as TierPrice[] | null) ?? null,
              minCorporateQty: p.minCorporateQty,
              personalisation: (p.personalisation as never) ?? (p.type === "flowers" ? { card: true, recipientName: true } : null),
              addons: addons.map((a) => ({ slug: a.slug, name: pick(a, "name", locale), priceFils: a.priceFils })),
              images: p.images.map((i) => i.url1x1 ?? i.url4x5!),
            }}
          />

          <DeliveryBlock productId={p.id} />

          {p.suitableFor.length > 0 && (
            <div>
              <p className="label">{t("product.suitableFor")}</p>
              <ul className="flex flex-wrap gap-2">
                {p.collections.map((c) => (
                  <li key={c.collectionId}>
                    <Link href={`/collections/${c.collection.slug}`} className="rounded-full bg-olive-100 px-3 py-1.5 text-xs text-olive-900 hover:bg-olive-200">
                      {pick(c.collection, "name", locale)}
                    </Link>
                  </li>
                ))}
                {p.occasions.slice(0, 4).map((o) => (
                  <li key={o.occasionId}>
                    <Link href={`/occasions/${o.occasion.slug}`} className="rounded-full bg-cream-100 px-3 py-1.5 text-xs text-ink hover:bg-cream-200">
                      {pick(o.occasion, "name", locale)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="divide-y divide-cream-300 border-y border-cream-300">
            {inside.length > 0 && (
              <details open className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between">
                  <H>{t("product.whatsInside")}</H>
                  <span className="text-brass-600 transition group-open:rotate-45">+</span>
                </summary>
                <ul className="mt-4 grid gap-2 text-[0.95rem]">
                  {inside.map((x, k) => (
                    <li key={k} className="flex gap-3">
                      <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-brass-500" />
                      <span>
                        {x.brand && <strong className="font-medium">{x.brand} </strong>}
                        {x.item}
                        {x.qty && <span className="text-muted"> · {x.qty}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {(p.description || p.descriptionAr) && (
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between">
                  <H>{t("product.details")}</H>
                  <span className="text-brass-600 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">{pick(p, "description", locale)}</p>
              </details>
            )}
            <details className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between">
                <H>{t("product.dietary")}</H>
                <span className="text-brass-600 transition group-open:rotate-45">+</span>
              </summary>
              <div className="mt-4 grid gap-2 text-[0.95rem] text-muted">
                {p.dietary.length > 0 && <p>{p.dietary.map((d) => d.replace(/_/g, "-")).join(" · ")}</p>}
                {p.halal === "halal" ? <p>{t("product.halal")}</p> : p.halal === "confirm" ? <p>{t("product.halalConfirm")}</p> : null}
                {p.allergens && (
                  <p>
                    <strong className="font-medium text-ink">{t("product.allergenNote")}:</strong> {p.allergens}
                  </p>
                )}
                <Link href="/policies/allergens" className="text-olive-800 underline underline-offset-4">
                  {t("policyNames.allergens")}
                </Link>
              </div>
            </details>
            {(p.careInfo || p.type === "flowers") && (
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between">
                  <H>{t("product.care")}</H>
                  <span className="text-brass-600 transition group-open:rotate-45">+</span>
                </summary>
                {p.careInfo && <p className="mt-4 whitespace-pre-line leading-relaxed text-muted">{p.careInfo}</p>}
                {p.type === "flowers" && <p className="mt-4 rounded-xl bg-cream-100 p-4 text-sm leading-relaxed text-ink">{t("product.substitution")}</p>}
              </details>
            )}
          </div>
        </div>
      </Container>

      {p.bundle && (
        <Container className="pb-16">
          <SectionHeading align="start" title={t("product.whatsInside")} />
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {p.bundle.items.map((bi) => (
              <div key={bi.id} className="text-sm">
                <Link href={`/product/${bi.product.slug}`} className="font-display text-xl text-olive-800 hover:underline">
                  {pick(bi.product, "name", locale)}
                </Link>
                <p className="text-muted">× {bi.qty}</p>
              </div>
            ))}
          </div>
        </Container>
      )}

      {complete.length > 0 && (
        <section className="paper border-y border-cream-200 py-16">
          <Container>
            <SectionHeading align="start" title={t("product.completeLook")} action={<Link href="/bundles" className="text-xs uppercase tracking-[0.2em] text-olive-800 underline-offset-4 hover:underline">{t("nav.bundles")}</Link>} />
            <Carousel label={t("product.completeLook")}>
              {complete.map((c) => (
                <ProductCard key={c.id} p={c} />
              ))}
            </Carousel>
          </Container>
        </section>
      )}

      <Container className="py-16">
        <SectionHeading align="start" title={t("product.reviews")} />
        {reviews.length ? (
          <ul className="grid gap-6 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-xl border border-cream-300 p-6">
                <p className="text-brass-600">{"★".repeat(r.rating)}</p>
                {r.title && <p className="mt-2 font-display text-xl">{r.title}</p>}
                <p className="mt-2 text-muted">{r.body}</p>
                <p className="mt-3 text-xs text-muted">
                  {r.authorName}
                  {r.verified && " · Verified purchase"}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">{t("product.noReviews")}</p>
        )}
      </Container>

      {related.length > 0 && (
        <Container className="pb-16">
          <SectionHeading align="start" title={t("product.related")} />
          <Carousel label={t("product.related")}>
            {related.map((r) => (
              <ProductCard key={r.id} p={r} />
            ))}
          </Carousel>
        </Container>
      )}
      <RecentlyViewed excludeId={p.id} title={t("product.recentlyViewed")} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {settings.features.demoMode && p.isSample && <span className="sr-only">Sample product</span>}
    </>
  );
}
