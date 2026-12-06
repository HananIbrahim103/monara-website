"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatAED } from "@/lib/money";
import { BagIcon, CheckIcon, CloseIcon } from "../ui/Icons";
import { track, useSite } from "../site/SiteProvider";
import { CakeAddonPrompt } from "./CakeAddonPrompt";
import type { AddonOption } from "@/lib/cake-addons";

interface Options {
  id: string;
  name: string;
  priceFils: number;
  unavailable: boolean;
  variants: { id: string; name: string; priceFils: number; unavailable: boolean }[];
  ribbon: string[];
  card: boolean;
  cakeMessage: boolean;
  customisable: boolean;
  addons: AddonOption[];
  images: string[];
}

/**
 * "Add to basket" straight from a product card. If the product has compulsory choices
 * (size/variant, ribbon colour) a small pop-up asks for them first; otherwise it adds instantly.
 */
export function QuickAdd({ productId, name }: { productId: string; name: string }) {
  const t = useTranslations("product");
  const locale = useLocale();
  const ar = locale === "ar";
  const { refreshCart } = useSite();
  const [state, setState] = useState<"idle" | "loading" | "added" | "error">("idle");
  const [opts, setOpts] = useState<Options | null>(null);
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState(false);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [ribbon, setRibbon] = useState("");
  const [cardMessage, setCardMessage] = useState("");
  const [cakeMessage, setCakeMessage] = useState("");
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const post = async (body: object) => {
    setState("loading");
    const res = await fetch(`/api/cart?locale=${locale}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, qty: 1, ...body }) });
    if (res.ok) {
      setState("added");
      setOpen(false);
      setPrompt(false);
      setToast(true);
      refreshCart();
      window.dispatchEvent(new Event("cart:updated"));
      track("add_to_cart", { productId, qty: 1, source: "quick_add" });
      setTimeout(() => setToast(false), 3500);
      setTimeout(() => setState("idle"), 1800);
    } else setState("error");
  };

  const click = async () => {
    setState("loading");
    const o: Options | null = opts ?? (await fetch(`/api/products/${productId}/options?locale=${locale}`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
    if (!o || o.unavailable) return setState("error");
    setOpts(o);
    if (o.customisable) {
      setState("idle");
      return setPrompt(true);
    }
    const needsChoice = o.variants.length > 1 || o.ribbon.length > 0;
    if (!needsChoice) return post({ variantId: o.variants[0]?.id ?? null });
    setVariantId(null);
    setRibbon("");
    setState("idle");
    setOpen(true);
  };

  const ready = opts && (opts.variants.length <= 1 || variantId) && (opts.ribbon.length === 0 || ribbon);
  const price = opts ? (opts.variants.find((v) => v.id === variantId)?.priceFils ?? opts.variants[0]?.priceFils ?? opts.priceFils) : 0;
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm transition ${on ? "border-olive-800 bg-olive-800 text-logo-cream" : "border-cream-300 bg-[#fffdf8] hover:border-brass-500"} disabled:opacity-40`;

  return (
    <>
      <button
        onClick={click}
        disabled={state === "loading"}
        className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur transition ${state === "added" ? "bg-olive-700 text-logo-cream" : state === "error" ? "bg-plum-100 text-plum-700" : "bg-cream-50/85 text-plum-700 hover:bg-cream-50"}`}
        aria-label={`${t("addToCart")} — ${name}`}
        title={state === "error" ? (ar ? "غير متاح حاليًا" : "Not available right now") : t("addToCart")}
      >
        {state === "loading" ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-plum-700/30 border-t-plum-700" />
        ) : state === "added" ? (
          <CheckIcon size={17} />
        ) : (
          <span className="relative">
            <BagIcon size={18} />
            <span className="absolute -end-1.5 -top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-plum-700 text-[10px] leading-none text-logo-cream">+</span>
          </span>
        )}
      </button>

      {open &&
        opts &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={opts.name}>
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
            <div className="reveal relative w-full max-w-md rounded-t-2xl bg-cream-50 p-6 shadow-2xl sm:rounded-2xl">
              <button className="absolute end-4 top-4 rounded-full p-2 hover:bg-cream-100" onClick={() => setOpen(false)} aria-label={ar ? "إغلاق" : "Close"}>
                <CloseIcon size={18} />
              </button>
              <p className="eyebrow text-brass-600">{ar ? "اختر قبل الإضافة" : "Choose before adding"}</p>
              <h3 className="mt-2 pe-8 text-2xl">{opts.name}</h3>

              {opts.variants.length > 1 && (
                <fieldset className="mt-5">
                  <legend className="label">
                    {ar ? "الحجم / الخيار" : "Size / option"} <span className="text-plum-600">*</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {opts.variants.map((v) => (
                      <button key={v.id} className={chip(variantId === v.id)} disabled={v.unavailable} onClick={() => setVariantId(v.id)} aria-pressed={variantId === v.id}>
                        {v.name} · {formatAED(v.priceFils, locale)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {opts.ribbon.length > 0 && (
                <fieldset className="mt-5">
                  <legend className="label">
                    {ar ? "لون الشريطة" : "Ribbon colour"} <span className="text-plum-600">*</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {opts.ribbon.map((r) => (
                      <button key={r} className={chip(ribbon === r)} onClick={() => setRibbon(r)} aria-pressed={ribbon === r}>
                        {r}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {opts.cakeMessage && (
                <label className="mt-5 block">
                  <span className="label">
                    {ar ? "الكتابة على الكيك" : "Message on the cake"} <span className="normal-case tracking-normal text-muted">({t("optional")})</span>
                  </span>
                  <input className="field" maxLength={40} value={cakeMessage} onChange={(e) => setCakeMessage(e.target.value)} />
                </label>
              )}
              {opts.card && (
                <label className="mt-4 block">
                  <span className="label">
                    {ar ? "رسالة البطاقة" : "Card message"} <span className="normal-case tracking-normal text-muted">({t("optional")})</span>
                  </span>
                  <textarea className="field" rows={2} maxLength={250} value={cardMessage} onChange={(e) => setCardMessage(e.target.value)} />
                </label>
              )}

              <button className="btn btn-primary mt-6 w-full" disabled={!ready || state === "loading"} onClick={() => post({ variantId: variantId ?? opts.variants[0]?.id ?? null, personalisation: { ribbon: ribbon || undefined, cardMessage: cardMessage || undefined, cakeMessage: cakeMessage || undefined } })}>
                {state === "loading" ? t("adding") : `${t("addToCart")} · ${formatAED(price, locale)}`}
              </button>
              {!ready && <p className="mt-2 text-center text-xs text-muted">{ar ? "يرجى اختيار الحقول المطلوبة (*)" : "Please choose the required options (*)"}</p>}
            </div>
          </div>,
          document.body,
        )}

      {prompt && opts && (
        <CakeAddonPrompt
          name={opts.name}
          priceFils={opts.priceFils}
          options={opts.addons}
          images={opts.images}
          busy={state === "loading"}
          error={state === "error"}
          onClose={() => setPrompt(false)}
          onAdd={(c) => post({ variantId: null, personalisation: c.addons.length ? { addons: c.addons, topperText: c.topperText || undefined } : undefined })}
        />
      )}

      {toast &&
        createPortal(
          <div className="reveal fixed inset-x-4 bottom-6 z-[85] mx-auto flex max-w-sm items-center justify-between gap-4 rounded-xl bg-olive-800 px-5 py-4 text-sm text-logo-cream shadow-2xl" role="status">
            <span className="flex items-center gap-2">
              <CheckIcon size={16} /> {t("added")}
            </span>
            <Link href="/cart" className="text-xs uppercase tracking-[0.16em] underline underline-offset-4">
              {t("viewCart")}
            </Link>
          </div>,
          document.body,
        )}
    </>
  );
}
