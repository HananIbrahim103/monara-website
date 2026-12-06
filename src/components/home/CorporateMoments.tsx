"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { NavProduct } from "@/lib/catalog";
import { formatAED } from "@/lib/money";
import { ChevronIcon } from "../ui/Icons";

export interface Moment {
  slug: string;
  name: string;
  products: NavProduct[];
  /** true when the moment has no products of its own and shows general corporate gifts instead */
  curated: boolean;
}

const INTERVAL = 4500;

/**
 * Home · Corporate gifting — 50/50 split.
 * Left: corporate moments stacked as rows (hover/focus previews, click opens that use case).
 * Right: an auto-advancing slideshow of the products in the selected moment.
 */
export function CorporateMoments({ moments }: { moments: Moment[] }) {
  const t = useTranslations("home");
  const locale = useLocale();
  const [active, setActive] = useState(0);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const m = moments[active];
  const slides = m?.products ?? [];

  const select = useCallback((i: number) => {
    setActive(i);
    setSlide(0);
  }, []);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setSlide((s) => (s + 1) % slides.length), INTERVAL);
    return () => clearInterval(id);
  }, [paused, slides.length, active]);

  if (!m) return null;
  const current = slides[slide];

  return (
    <section className="velvet-olive on-dark" aria-labelledby="corporate-title">
      <div className="grid lg:grid-cols-2">
        {/* Moments */}
        <div className="flex flex-col justify-center px-4 py-16 sm:px-10 lg:py-20 lg:ps-[max(2.5rem,calc((100vw-1320px)/2+2.5rem))] lg:pe-16">
          <h2 id="corporate-title" className="text-[2.3rem] leading-[1.08] !text-logo-cream sm:text-[2.9rem]">
            {t("corporateTitle")}
          </h2>
          <ul className="mt-10 border-t border-logo-cream/20" role="list">
            {moments.map((x, i) => (
              <li key={x.slug} className="border-b border-logo-cream/20">
                <Link
                  href={`/collections/${x.slug}`}
                  onMouseEnter={() => select(i)}
                  onFocus={() => select(i)}
                  aria-current={i === active ? "true" : undefined}
                  className={`group flex items-center justify-between gap-4 py-4 transition-colors sm:py-5 ${i === active ? "text-logo-cream" : "text-logo-cream/55 hover:text-logo-cream"}`}
                >
                  <span className="font-display text-[1.6rem] leading-tight sm:text-[1.9rem]">{x.name}</span>
                  <ChevronIcon size={18} className={`shrink-0 transition-transform rtl:rotate-180 ${i === active ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0 group-hover:opacity-100 rtl:translate-x-1"}`} />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/corporate" className="mt-10 inline-flex items-center gap-1.5 self-start text-xs uppercase tracking-[0.2em] text-brass-200 hover:text-logo-cream">
            {t("corporateExplore")} <ChevronIcon size={14} className="rtl:rotate-180" />
          </Link>
        </div>

        {/* Slideshow */}
        <div
          className="relative min-h-[440px] overflow-hidden bg-olive-900 sm:min-h-[560px] lg:min-h-[680px]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          role="region"
          aria-roledescription="carousel"
          aria-label={m.name}
        >
          {slides.map((p, i) => (
            <Image
              key={`${m.slug}-${p.slug}`}
              src={p.image}
              alt={p.name}
              fill
              sizes="(max-width:1024px) 100vw, 50vw"
              className={`object-cover transition-opacity duration-1000 ${i === slide ? "opacity-100" : "opacity-0"}`}
              aria-hidden={i !== slide}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" aria-hidden />
          {current && (
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6 sm:p-10" aria-live="polite">
              <div>
                {m.curated && <p className="mb-2 max-w-sm text-xs text-logo-cream/80">{t("corporateCurated")}</p>}
                <p className="font-display text-2xl text-logo-cream sm:text-3xl">{current.name}</p>
                <p className="mt-1 text-sm text-logo-cream/85">
                  {current.fromPrice ? t("fromPriceShort", { price: formatAED(current.priceFils, locale) }) : formatAED(current.priceFils, locale)}
                </p>
              </div>
              <Link href={`/product/${current.slug}`} className="btn btn-light !min-h-[42px] !px-5 !text-[0.72rem]">
                {t("corporateDiscover")}
              </Link>
            </div>
          )}
          {slides.length > 1 && (
            <div className="absolute end-6 top-6 flex gap-1.5 sm:end-10 sm:top-8">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setSlide(i)}
                  className={`h-1 rounded-sm transition-all ${i === slide ? "w-8 bg-logo-cream" : "w-4 bg-logo-cream/45 hover:bg-logo-cream/70"}`}
                  aria-label={`${i + 1} / ${slides.length}`}
                  aria-current={i === slide ? "true" : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
