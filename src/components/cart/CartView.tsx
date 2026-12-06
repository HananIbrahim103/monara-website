"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatAED } from "@/lib/money";
import { AskWhatsApp } from "../site/Contact";
import { track, useSite } from "../site/SiteProvider";
import { MinusIcon, PlusIcon } from "../ui/Icons";
import { EMIRATES, formatDeliveryDate } from "../product/DeliveryBlock";

export interface CartLine {
  id: string;
  productId: string;
  slug: string;
  name: string;
  variantId: string | null;
  variantName: string | null;
  variants: { id: string; name: string; priceFils: number }[];
  image: string | null;
  qty: number;
  unitFils: number;
  lineFils: number;
  personalisation: { recipientName?: string; cardMessage?: string; ribbon?: string; note?: string; topperText?: string } | null;
  addons: { slug: string; name: string; priceFils: number }[];
  available: boolean;
}
export interface CartData {
  count: number;
  items: CartLine[];
  subtotalFils: number;
}

export function useCart() {
  const locale = useLocale();
  const { refreshCart } = useSite();
  const [cart, setCart] = useState<CartData | null>(null);
  const load = useCallback(() => fetch(`/api/cart?locale=${locale}`, { cache: "no-store" }).then((r) => r.json()).then(setCart), [locale]);
  useEffect(() => {
    load();
  }, [load]);
  const mutate = async (method: "PATCH" | "DELETE", body?: object, query = "") => {
    const r = await fetch(`/api/cart?locale=${locale}${query}`, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    if (r.ok) setCart(await r.json());
    refreshCart();
  };
  return { cart, load, mutate };
}

export function CartView({ recommendations }: { recommendations: React.ReactNode }) {
  const t = useTranslations("cart");
  const tp = useTranslations("product");
  const td = useTranslations("deliveryBlock");
  const te = useTranslations("emirates");
  const locale = useLocale();
  const { cart, mutate } = useCart();
  const [emirate, setEmirate] = useState("dubai");
  const [est, setEst] = useState<{ feeFils: number; freeOverFils: number | null; earliest: { date: string } | null; served: boolean } | null>(null);

  useEffect(() => {
    try {
      setEmirate(localStorage.getItem("monarch.emirate") ?? "dubai");
    } catch {
      /* ignore */
    }
  }, []);
  const ids = cart?.items.map((i) => i.productId).join(",");
  useEffect(() => {
    if (!ids) return;
    fetch("/api/delivery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ emirate, productIds: ids.split(",") }) })
      .then((r) => r.json())
      .then(setEst);
  }, [emirate, ids]);

  if (!cart) return <p className="py-20 text-center text-muted">…</p>;
  if (!cart.items.length)
    return (
      <div className="py-24 text-center">
        <p className="font-display text-3xl text-olive-800">{t("empty")}</p>
        <Link href="/hampers" className="btn btn-primary mt-8">
          {t("emptyCta")}
        </Link>
      </div>
    );

  const free = est?.freeOverFils;
  const remaining = free ? Math.max(0, free - cart.subtotalFils) : null;
  const delivery = est ? (free && cart.subtotalFils >= free ? 0 : est.feeFils) : null;

  return (
    <div className="grid gap-12 pb-28 lg:grid-cols-[1.6fr_1fr] lg:pb-0">
      <div>
        {free != null && (
          <div className="mb-8 rounded-xl bg-cream-100 p-5" role="status">
            <p className="text-sm">{remaining ? t("freeProgress", { amount: formatAED(remaining, locale), emirate: te(emirate) }) : t("freeReached", { emirate: te(emirate) })}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-cream-300">
              <div className="h-full rounded-full bg-olive-700 transition-all duration-700" style={{ width: `${Math.min(100, (cart.subtotalFils / free) * 100)}%` }} />
            </div>
          </div>
        )}
        <ul className="divide-y divide-cream-300 border-y border-cream-300">
          {cart.items.map((i) => (
            <li key={i.id} className="flex gap-4 py-6 sm:gap-6">
              <Link href={`/product/${i.slug}`} className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-xl bg-cream-100 sm:w-28">
                {i.image && <Image src={i.image} alt="" fill sizes="112px" className="object-cover" />}
              </Link>
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex justify-between gap-4">
                  <Link href={`/product/${i.slug}`} className="font-display text-xl leading-tight text-olive-800 hover:underline">
                    {i.name}
                  </Link>
                  <p className="shrink-0">{formatAED(i.lineFils, locale)}</p>
                </div>
                {i.variants.length > 1 ? (
                  <select className="field !min-h-9 !w-auto !py-1 !text-sm" value={i.variantId ?? ""} onChange={(e) => mutate("PATCH", { itemId: i.id, variantId: e.target.value })} aria-label={tp("variant")}>
                    {i.variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  i.variantName && <p className="text-sm text-muted">{i.variantName}</p>
                )}
                {i.personalisation?.recipientName && <p className="text-sm text-muted">{t("for", { name: i.personalisation.recipientName })}</p>}
                {i.personalisation?.cardMessage && <p className="line-clamp-2 text-sm italic text-muted">{t("card", { message: i.personalisation.cardMessage })}</p>}
                {i.addons.length > 0 && (
                  <ul className="grid gap-0.5 text-sm text-muted">
                    {i.addons.map((a) => (
                      <li key={a.slug}>
                        + {a.name}
                        {a.slug.startsWith("topper-") && i.personalisation?.topperText ? ` “${i.personalisation.topperText}”` : ""} · {formatAED(a.priceFils, locale)}
                      </li>
                    ))}
                  </ul>
                )}
                {i.personalisation?.note && <p className="text-sm italic text-muted">{i.personalisation.note}</p>}
                {!i.available && <p className="text-sm text-[#9b2c2c]">{tp("unavailable")}</p>}
                {est?.earliest && <p className="text-xs text-olive-800">{t("estimated", { date: formatDeliveryDate(est.earliest.date, locale, td) })}</p>}
                <div className="mt-auto flex items-center gap-4">
                  <div className="flex items-center rounded-full border border-cream-300">
                    <button className="p-2" onClick={() => i.qty > 1 && mutate("PATCH", { itemId: i.id, qty: i.qty - 1 })} aria-label="−">
                      <MinusIcon size={14} />
                    </button>
                    <span className="w-7 text-center text-sm" aria-live="polite">
                      {i.qty}
                    </span>
                    <button className="p-2" onClick={() => mutate("PATCH", { itemId: i.id, qty: i.qty + 1 })} aria-label="+">
                      <PlusIcon size={14} />
                    </button>
                  </div>
                  <button className="text-xs uppercase tracking-[0.14em] text-muted underline-offset-4 hover:text-olive-800 hover:underline" onClick={() => mutate("DELETE", undefined, `&itemId=${i.id}`)}>
                    {t("remove")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-14">{recommendations}</div>
      </div>

      <aside className="h-fit rounded-xl border border-cream-300 bg-[#fffdf8] p-6 lg:sticky lg:top-[calc(var(--header-h)+24px)]">
        <h2 className="font-display text-2xl">{t("title")}</h2>
        <label className="mt-5 flex items-center justify-between gap-3 text-sm">
          <span className="text-muted">{td("emirate")}</span>
          <select
            className="field !min-h-9 !w-auto !py-1 !text-sm"
            value={emirate}
            onChange={(e) => {
              setEmirate(e.target.value);
              try {
                localStorage.setItem("monarch.emirate", e.target.value);
              } catch {
                /* ignore */
              }
            }}
          >
            {EMIRATES.map((e) => (
              <option key={e} value={e}>
                {te(e)}
              </option>
            ))}
          </select>
        </label>
        <dl className="mt-5 grid gap-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t("subtotal")}</dt>
            <dd>{formatAED(cart.subtotalFils, locale)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{t("delivery")}</dt>
            <dd>{delivery == null ? t("deliveryAtCheckout") : delivery === 0 ? td("free") : formatAED(delivery, locale)}</dd>
          </div>
          <div className="hairline my-1" />
          <div className="flex justify-between text-base">
            <dt>{t("total")}</dt>
            <dd className="font-medium">{formatAED(cart.subtotalFils + (delivery ?? 0), locale)}</dd>
          </div>
          <p className="text-xs text-muted">{tp("vatIncluded")}</p>
        </dl>
        <Link href="/checkout" className="btn btn-primary mt-6 hidden w-full lg:flex" onClick={() => track("checkout_started", { valueFils: cart.subtotalFils })}>
          {t("checkout")}
        </Link>
        <div className="mt-6 border-t border-cream-300 pt-5">
          <p className="mb-3 text-sm text-muted">{t("questions")}</p>
          <AskWhatsApp className="btn btn-outline w-full text-olive-800" label="WhatsApp" />
        </div>
      </aside>

      {/* Persistent mobile checkout bar (sits above the quick-contact bar) */}
      <div className="fixed inset-x-0 bottom-[76px] z-40 px-3 lg:hidden">
        <Link href="/checkout" className="btn btn-primary w-full shadow-xl" onClick={() => track("checkout_started", { valueFils: cart.subtotalFils })}>
          {t("checkout")} · {formatAED(cart.subtotalFils + (delivery ?? 0), locale)}
        </Link>
      </div>
    </div>
  );
}
