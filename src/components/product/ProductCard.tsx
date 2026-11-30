"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatAED } from "@/lib/money";
import type { ProductCardData } from "@/lib/catalog";
import { HeartIcon } from "../ui/Icons";
import { useSite } from "../site/SiteProvider";

export function ProductCard({ p, priority, sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" }: { p: ProductCardData; priority?: boolean; sizes?: string }) {
  const locale = useLocale();
  const t = useTranslations("product");
  const { wishlist, toggleWishlist, demoMode } = useSite();
  const saved = wishlist.includes(p.id);
  const price = formatAED(p.priceFils, locale);

  return (
    <article className="group relative">
      <Link href={`/product/${p.slug}`} className="block" aria-label={p.name}>
        <div className="zoom-img relative aspect-[4/5] overflow-hidden rounded-[18px] bg-cream-100">
          {p.image ? (
            <>
              <Image src={p.image.url} alt={p.image.alt} fill sizes={sizes} priority={priority} className="object-cover" />
              {p.hoverImage && (
                <Image src={p.hoverImage} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100" aria-hidden />
              )}
            </>
          ) : (
            <div className="paper absolute inset-0" />
          )}
          {demoMode && p.image?.isPlaceholder && (
            <span className="absolute bottom-3 start-3 rounded-full bg-cream-50/90 px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.14em] text-muted">{t("demoImage")}</span>
          )}
        </div>
      </Link>
      <button
        onClick={() => toggleWishlist(p.id)}
        className="absolute end-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-cream-50/85 text-plum-700 backdrop-blur transition hover:bg-cream-50"
        aria-pressed={saved}
        aria-label={saved ? t("wishlistRemove") : t("wishlistAdd")}
      >
        <HeartIcon size={18} filled={saved} />
      </button>
      <div className="mt-4 px-1">
        <h3 className="font-display text-[1.28rem] leading-snug">
          <Link href={`/product/${p.slug}`} className="hover:underline hover:decoration-brass-500 hover:underline-offset-4">
            {p.name}
          </Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[0.95rem] text-ink">
          <span>{p.fromPrice ? t("fromPrice", { price }) : price}</span>
          {demoMode && p.priceIsPlaceholder && <span className="text-[0.65rem] uppercase tracking-[0.14em] text-muted">{t("samplePrice")}</span>}
        </p>
        <p className="mt-1 text-xs text-muted">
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
