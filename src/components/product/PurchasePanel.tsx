"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatAED } from "@/lib/money";
import { unitPriceForQty, type TierPrice } from "@/lib/pricing";
import { AskWhatsApp } from "../site/Contact";
import { track, useSite } from "../site/SiteProvider";
import { CheckIcon, HeartIcon, MinusIcon, PlusIcon, ShareIcon, TruckIcon } from "../ui/Icons";
import { CakeAddonPrompt, type AddonChoice } from "./CakeAddonPrompt";
import { AddonCatalogue } from "../custom/AddonCatalogue";
import { needsTopperText, toggleAddon, type AddonOption, type CakeSpec } from "@/lib/cake-addons";
import { Wordmark } from "../brand/Wordmark";

export interface PurchaseProduct {
  id: string;
  slug: string;
  name: string;
  type: string;
  priceFils: number;
  priceIsPlaceholder: boolean;
  availability: string;
  stockQty: number | null;
  leadTimeHours: number;
  variants: { id: string; name: string; priceFils: number; availability: string }[];
  tiers: TierPrice[] | null;
  minCorporateQty: number | null;
  personalisation: { card?: boolean; recipientName?: boolean; ribbon?: string[]; cakeMessage?: boolean; cake?: CakeSpec } | null;
  addons: AddonOption[];
  images: string[];
}

export function PurchasePanel({ p }: { p: PurchaseProduct }) {
  const t = useTranslations("product");
  const locale = useLocale();
  const { refreshCart, wishlist, toggleWishlist, demoMode } = useSite();
  const [variantId, setVariantId] = useState(p.variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [recipientName, setRecipientName] = useState("");
  const [cardMessage, setCardMessage] = useState("");
  const [cakeMessage, setCakeMessage] = useState("");
  const [ribbon, setRibbon] = useState("");
  const [note, setNote] = useState("");
  const [candles, setCandles] = useState<string[]>([]);
  const [prompt, setPrompt] = useState<null | "ask" | "browse">(null);
  const [state, setState] = useState<"idle" | "adding" | "added" | "error">("idle");
  const [copied, setCopied] = useState(false);

  const variant = p.variants.find((v) => v.id === variantId);
  const unit = useMemo(() => (variant ? variant.priceFils : unitPriceForQty(p.priceFils, qty, p.tiers)), [variant, p.priceFils, qty, p.tiers]);
  const unavailable = p.availability === "unavailable" || variant?.availability === "unavailable";
  const maxQty = p.availability === "limited" && p.stockQty != null ? p.stockQty : 500;
  const saved = wishlist.includes(p.id);
  const pers = p.personalisation ?? {};
  const cake = pers.cake ?? null;
  const addonFils = p.addons.filter((a) => candles.includes(a.slug)).reduce((s, a) => s + a.priceFils, 0);

  useEffect(() => {
    track("product_view", { productId: p.id, type: p.type });
    try {
      const k = "monarch.recent";
      const prev: string[] = JSON.parse(localStorage.getItem(k) ?? "[]");
      localStorage.setItem(k, JSON.stringify([p.id, ...prev.filter((x) => x !== p.id)].slice(0, 12)));
    } catch {
      /* ignore */
    }
  }, [p.id, p.type]);

  const add = async (c: AddonChoice = { addons: candles, topperText: "" }) => {
    setState("adding");
    const res = await fetch(`/api/cart?locale=${locale}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: p.id, variantId, qty, personalisation: { recipientName, cardMessage, ribbon, cakeMessage, note, ...(c.addons.length ? { addons: c.addons, topperText: needsTopperText(c.addons) ? c.topperText : undefined } : {}) } }),
    });
    if (res.ok) {
      setState("added");
      setPrompt(null);
      setCandles([]);
      refreshCart();
      window.dispatchEvent(new Event("cart:updated"));
      track("add_to_cart", { productId: p.id, qty, valueFils: unit * qty });
    } else setState("error");
  };

  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
      track("share", { productId: p.id });
    } catch {
      /* cancelled */
    }
  };

  return (
    <div className="grid gap-7">
      <div>
        <p className="flex flex-wrap items-baseline gap-3 text-2xl text-ink">
          <span>{formatAED(unit, locale)}</span>
          {addonFils > 0 && <span className="text-base text-olive-800">+ {formatAED(addonFils, locale)} {locale === "ar" ? "شموع" : "candles"}</span>}
          <span className="text-xs uppercase tracking-[0.14em] text-muted">{t("vatIncluded")}</span>
          {demoMode && p.priceIsPlaceholder && <span className="rounded-full bg-cream-200 px-2 py-0.5 text-[0.62rem] uppercase tracking-[0.14em] text-muted">{t("samplePrice")}</span>}
        </p>
        <p className="mt-2 text-sm text-olive-800">
          {p.availability === "made_to_order"
            ? t("madeToOrder", { hours: p.leadTimeHours })
            : p.availability === "limited" && p.stockQty != null && p.stockQty <= 5
              ? t("lowStock", { count: p.stockQty })
              : unavailable
                ? t("unavailable")
                : t("inStock")}
        </p>
      </div>

      {p.variants.length > 0 && (
        <fieldset>
          <legend className="label">{t("variant")}</legend>
          <div className="flex flex-wrap gap-2">
            {p.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                aria-pressed={v.id === variantId}
                disabled={v.availability === "unavailable"}
                className={`rounded-full border px-4 py-2.5 text-sm transition ${v.id === variantId ? "border-olive-800 bg-olive-800 text-logo-cream" : "border-cream-300 bg-[#fffdf8] hover:border-brass-500"} disabled:opacity-40`}
              >
                {v.name} · {formatAED(v.priceFils, locale)}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {p.tiers && p.tiers.length > 0 && !variant && (
        <div className="rounded-xl border border-cream-300 bg-cream-100/60 p-4 text-sm">
          <p className="label !mb-2">{t("tierPricing")}</p>
          <ul className="grid gap-1">
            {p.tiers.map((tr) => (
              <li key={tr.minQty} className={qty >= tr.minQty ? "text-olive-800" : "text-muted"}>
                {t("tierRow", { qty: tr.minQty, price: formatAED(tr.priceFils, locale) })}
              </li>
            ))}
          </ul>
          {p.minCorporateQty && <p className="mt-2 text-xs text-muted">{t("minCorporate", { qty: p.minCorporateQty })}</p>}
        </div>
      )}

      {(pers.card || pers.recipientName || pers.ribbon || pers.cakeMessage) && (
        <fieldset className="grid gap-4">
          <legend className="font-display text-2xl">{t("personalise")}</legend>
          {pers.recipientName && (
            <label>
              <span className="label">
                {t("recipientName")} <span className="normal-case tracking-normal">({t("optional")})</span>
              </span>
              <input className="field" value={recipientName} onChange={(e) => setRecipientName(e.target.value.slice(0, 80))} />
            </label>
          )}
          {pers.cakeMessage && (
            <label>
              <span className="label">
                Message on cake <span className="normal-case tracking-normal">({t("optional")})</span>
              </span>
              <input className="field" value={cakeMessage} maxLength={40} onChange={(e) => setCakeMessage(e.target.value)} />
            </label>
          )}
          {pers.card && (
            <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
              <label>
                <span className="label">
                  {t("cardMessage")} <span className="normal-case tracking-normal">({t("optional")})</span>
                </span>
                <textarea className="field" rows={5} maxLength={250} value={cardMessage} onChange={(e) => setCardMessage(e.target.value)} aria-describedby="card-help" />
                <span id="card-help" className="mt-1 block text-xs text-muted">
                  {t("cardMessageHelp")} · {cardMessage.length}/250
                </span>
              </label>
              <CardPreview to={recipientName} message={cardMessage} label={t("cardPreview")} />
            </div>
          )}
          {pers.ribbon && (
            <div>
              <span className="label">
                {t("ribbon")} <span className="normal-case tracking-normal">({t("optional")})</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {pers.ribbon.map((r) => (
                  <button key={r} type="button" onClick={() => setRibbon(ribbon === r ? "" : r)} aria-pressed={ribbon === r} className={`rounded-full border px-3.5 py-2 text-sm ${ribbon === r ? "border-olive-800 text-olive-800" : "border-cream-300"}`}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}
        </fieldset>
      )}

      {cake && (
        <div className="grid gap-5">
          <p className="flex flex-wrap gap-2 text-sm">
            <span className="border border-cream-300 bg-[#fffdf8] px-3 py-1.5" dir="ltr">
              {cake.weight} · {cake.inches} inch
            </span>
            <span className={`px-3 py-1.5 ${cake.customisable ? "bg-olive-700 text-logo-cream" : "border border-cream-300 bg-[#fffdf8]"}`}>{t(cake.customisable ? "customisable" : "notCustomisable")}</span>
          </p>
          {cake.customisable ? (
            <div>
              <p className="text-sm text-muted">{locale === "ar" ? "أضف توبر أو شموعًا أو زهورًا أو شوكولاتة (بسعر إضافي)." : "Add a topper, candles, fresh flowers or chocolates (charged on top)."}</p>
              <button className="btn btn-outline mt-3 text-olive-800" onClick={() => setPrompt("browse")}>
                {locale === "ar" ? "تصفّح الإضافات" : "Browse add-ons"}
              </button>
            </div>
          ) : (
            <fieldset>
              <legend className="mb-3 font-display text-2xl">
                {locale === "ar" ? "أضف شموعًا" : "Add candles"} <span className="text-sm text-muted">({t("optional")})</span>
              </legend>
              <AddonCatalogue groups={["candles"]} options={p.addons} selected={candles} onToggle={(s) => setCandles((x) => toggleAddon(x, s))} locale={locale} />
            </fieldset>
          )}
          <label>
            <span className="label">
              {locale === "ar" ? "ملاحظة" : "Add a note"} <span className="normal-case tracking-normal">({t("optional")})</span>
            </span>
            <textarea className="field" rows={2} maxLength={250} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>
      )}

      <div className="flex items-stretch gap-3">
        <div className="flex items-center rounded-full border border-cream-300 bg-[#fffdf8]">
          <button type="button" className="p-3.5" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−">
            <MinusIcon size={16} />
          </button>
          <label className="sr-only" htmlFor="qty">
            {t("quantity")}
          </label>
          <input id="qty" inputMode="numeric" className="w-10 bg-transparent text-center" value={qty} onChange={(e) => setQty(Math.max(1, Math.min(maxQty, Number(e.target.value.replace(/\D/g, "")) || 1)))} />
          <button type="button" className="p-3.5" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="+">
            <PlusIcon size={16} />
          </button>
        </div>
        <button className="btn btn-primary flex-1 !text-[0.85rem]" onClick={() => (cake?.customisable ? setPrompt("ask") : add())} disabled={unavailable || state === "adding"}>
          {state === "adding" ? t("adding") : `${t("addToCart")} · ${formatAED((unit + addonFils) * qty, locale)}`}
        </button>
      </div>
      {prompt && <CakeAddonPrompt name={p.name} priceFils={unit} qty={qty} options={p.addons} images={p.images} startBrowsing={prompt === "browse"} busy={state === "adding"} error={state === "error"} onClose={() => setPrompt(null)} onAdd={(c) => add(c)} />}
      {state === "added" && (
        <p className="-mt-3 flex items-center gap-2 text-sm text-olive-800" role="status">
          <CheckIcon size={18} /> {t("added")} ·{" "}
          <Link href="/cart" className="underline underline-offset-4">
            {t("viewCart")}
          </Link>
        </p>
      )}

      <div className="-mt-2 flex flex-wrap gap-x-5 gap-y-3 text-sm">
        <button onClick={() => toggleWishlist(p.id)} className="inline-flex items-center gap-2 text-olive-800" aria-pressed={saved}>
          <HeartIcon size={18} filled={saved} /> {saved ? t("wishlistRemove") : t("wishlistAdd")}
        </button>
        <Link href={`/corporate/quote?product=${p.slug}`} className="inline-flex items-center gap-2 text-olive-800 underline-offset-4 hover:underline">
          <TruckIcon size={18} /> {t("requestCorporate")}
        </Link>
        <button onClick={share} className="inline-flex items-center gap-2 text-olive-800">
          <ShareIcon size={18} /> {copied ? t("copied") : t("share")}
        </button>
      </div>
      <AskWhatsApp className="btn btn-outline w-full text-olive-800" />
    </div>
  );
}

/** Live card preview in Monàra styling. */
export function CardPreview({ to, message, label }: { to?: string; message: string; label: string }) {
  return (
    <figure aria-label={label} className="relative mx-auto flex aspect-[4/5] w-full max-w-[200px] flex-col items-center rounded-md border border-brass-300 bg-[#fbf6ea] p-4 text-center shadow-[0_18px_30px_-20px_rgba(85,99,64,.5)]">
      <div className="absolute inset-1.5 rounded-sm border border-brass-300/60" aria-hidden />
      <Wordmark className="mt-1 h-5 w-auto text-olive-800" sub={false} />
      <div className="my-2 h-px w-10 bg-brass-500/60" />
      {to && <p className="font-display text-sm italic text-olive-800">{to}</p>}
      <p className="mt-1 line-clamp-[7] whitespace-pre-wrap break-words font-display text-[0.82rem] leading-snug text-ink">{message || "…"}</p>
      <figcaption className="absolute -bottom-6 text-[0.62rem] uppercase tracking-[0.2em] text-muted">{label}</figcaption>
    </figure>
  );
}
