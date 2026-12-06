"use client";

import Image from "next/image";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatAED } from "@/lib/money";
import type { ProductCardData } from "@/lib/catalog";
import { ChevronIcon, HeartIcon } from "../ui/Icons";
import { useSite } from "../site/SiteProvider";
import { QuickAdd } from "./QuickAdd";

/** Square, sharp-edged product card with centred text. Cakes with several pictures can be flicked through with arrows. */
export function ProductCard({ p, priority, sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px" }: { p: ProductCardData; priority?: boolean; sizes?: string }) {
  const locale = useLocale();
  const t = useTranslations("product");
  const { wishlist, toggleWishlist, demoMode } = useSite();
  const [i, setI] = useState(0);
  const saved = wishlist.includes(p.id);
  const price = formatAED(p.priceFils, locale);
  const gallery = p.type === "cake" ? p.images : p.images.slice(0, 1);
  const n = gallery.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const arrow = "absolute top-1/2 z-10 flex h-9 w-8 -translate-y-1/2 items-center justify-center bg-cream-50/85 text-ink hover:bg-cream-50";
  const src = gallery[i] ?? p.image?.url;

  return (
    <article className="group">
      <div className="relative aspect-square overflow-hidden bg-cream-100">
        <Link href={`/product/${p.slug}`} className="absolute inset-0 block" aria-label={p.name}>
          {p.image && src ? (
            <>
              <Image key={src} src={src} alt={p.image.alt} fill sizes={sizes} priority={priority} className="object-cover" />
              {n === 1 && p.hoverImage && (
                <Image src={p.hoverImage} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100" aria-hidden />
              )}
            </>
          ) : (
            <div className="paper absolute inset-0" />
          )}
        </Link>
        {p.cake && (
          <span className={`pointer-events-none absolute start-2 top-2 z-10 px-2 py-1 text-[0.62rem] uppercase tracking-[0.08em] ${p.cake.customisable ? "bg-olive-700 text-logo-cream" : "bg-cream-50/90 text-ink"}`}>
            {t(p.cake.customisable ? "customisable" : "notCustomisable")}
          </span>
        )}
        {demoMode && p.image?.isPlaceholder && <span className="pointer-events-none absolute bottom-2 start-2 bg-cream-50/90 px-2 py-1 text-[0.62rem] uppercase tracking-[0.1em] text-muted">{t("demoImage")}</span>}
        <button
          onClick={() => toggleWishlist(p.id)}
          className="absolute end-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-cream-50/85 text-plum-700 transition hover:bg-cream-50"
          aria-pressed={saved}
          aria-label={saved ? t("wishlistRemove") : t("wishlistAdd")}
        >
          <HeartIcon size={17} filled={saved} />
        </button>
        {p.availability !== "unavailable" && (
          <div className="absolute bottom-2 end-2 z-10">
            <QuickAdd productId={p.id} name={p.name} />
          </div>
        )}
        {n > 1 && (
          <>
            <button className={`${arrow} start-0`} onClick={() => go(-1)} aria-label={t("previous")}>
              <ChevronIcon className="rotate-180 rtl:rotate-0" size={16} />
            </button>
            <button className={`${arrow} end-0`} onClick={() => go(1)} aria-label={t("next")}>
              <ChevronIcon className="rtl:rotate-180" size={16} />
            </button>
            <span className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1" aria-hidden>
              {gallery.map((u, k) => (
                <span key={u} className={`h-1.5 w-1.5 rounded-full ring-1 ring-black/10 ${k === i ? "bg-olive-700" : "bg-cream-50"}`} />
              ))}
            </span>
          </>
        )}
      </div>
      <div className="mt-3 px-1 text-center">
        <h3 className="font-display text-[0.98rem] leading-snug sm:text-[1.05rem]">
          <Link href={`/product/${p.slug}`} className="hover:underline hover:decoration-brass-500 hover:underline-offset-4">
            {p.name}
          </Link>
        </h3>
        {p.cake && (
          <p className="mt-1 text-xs text-muted" dir="ltr">
            {p.cake.weight} · {p.cake.inches} inch
          </p>
        )}
        <p className="mt-1 flex flex-wrap items-baseline justify-center gap-x-2 text-[0.92rem] text-ink">
          <span>{p.fromPrice ? t("fromPrice", { price }) : price}</span>
          {demoMode && p.priceIsPlaceholder && <span className="text-[0.62rem] uppercase tracking-[0.1em] text-muted">{t("samplePrice")}</span>}
        </p>
        <p className="mt-0.5 text-xs text-muted">
          {p.availability === "made_to_order"
            ? t("madeToOrder", { hours: p.leadTimeHours })
            : p.availability === "limited" && p.stockQty != null && p.stockQty <= 5
              ? t("lowStock", { count: p.stockQty })
              : p.availability === "unavailable"
                ? t("unavailable")
                : t("inStock")}
        </p>
      </div>
    </article>
  );
}
