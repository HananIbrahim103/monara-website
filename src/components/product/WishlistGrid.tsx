"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import type { ProductCardData } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { useSite } from "../site/SiteProvider";
import { ShareIcon } from "../ui/Icons";

/** Guest wishlist (localStorage) with a shareable link (?ids=…). Account sync is Phase 2. */
export function WishlistGrid() {
  const t = useTranslations("wishlist");
  const locale = useLocale();
  const sp = useSearchParams();
  const { wishlist } = useSite();
  const shared = sp.get("ids")?.split(",").filter(Boolean);
  const ids = shared ?? wishlist;
  const [items, setItems] = useState<ProductCardData[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!ids.length) return setItems([]);
    fetch(`/api/products?ids=${ids.join(",")}&locale=${locale}`)
      .then((r) => r.json())
      .then((d) => setItems(d.products ?? []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(","), locale]);

  if (!ids.length) return <p className="mt-12 text-muted">{t("empty")}</p>;
  return (
    <>
      {!shared && (
        <button
          className="mt-6 inline-flex items-center gap-2 text-sm text-olive-800 underline underline-offset-4"
          onClick={async () => {
            await navigator.clipboard.writeText(`${location.origin}${location.pathname}?ids=${wishlist.join(",")}`);
            setCopied(true);
          }}
        >
          <ShareIcon size={16} /> {copied ? "✓" : t("share")}
        </button>
      )}
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>
    </>
  );
}
