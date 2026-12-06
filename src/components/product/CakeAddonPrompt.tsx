"use client";

import Image from "next/image";
import { useState } from "react";
import { useLocale } from "next-intl";
import { formatAED } from "@/lib/money";
import { groupsFor, needsTopperText, toggleAddon, type AddonOption } from "@/lib/cake-addons";
import { AddonCatalogue } from "../custom/AddonCatalogue";
import { Modal } from "../ui/Modal";

export interface AddonChoice {
  addons: string[];
  topperText: string;
}

/** Asks "any add-ons?" before a customisable cake goes in the basket, then shows the catalogue with a running total. */
export function CakeAddonPrompt({
  name,
  priceFils,
  qty = 1,
  options,
  images,
  startBrowsing = false,
  busy,
  error,
  onAdd,
  onClose,
}: {
  name: string;
  priceFils: number;
  qty?: number;
  options: AddonOption[];
  images: string[];
  startBrowsing?: boolean;
  busy: boolean;
  error?: boolean;
  onAdd: (c: AddonChoice) => void;
  onClose: () => void;
}) {
  const locale = useLocale();
  const ar = locale === "ar";
  const [browse, setBrowse] = useState(startBrowsing);
  const [addons, setAddons] = useState<string[]>([]);
  const [topperText, setTopperText] = useState("");
  const extra = options.filter((o) => addons.includes(o.slug)).reduce((s, o) => s + o.priceFils, 0);
  const ready = !needsTopperText(addons) || topperText.trim().length > 0;
  const problem = error && (
    <p className="mb-3 bg-olive-100 p-3 text-sm text-olive-900" role="alert">
      {ar ? "تعذّرت الإضافة، حاول مرة أخرى." : "We couldn't add this. Please try again."}
    </p>
  );

  if (!browse)
    return (
      <Modal
        title={ar ? "هل تودّ إضافة شيء؟" : "Would you like any add-ons?"}
        onClose={onClose}
        footer={
          <div>
            {problem}
            <div className="grid gap-3 sm:grid-cols-2">
              <button className="btn btn-outline text-olive-800" disabled={busy} onClick={() => onAdd({ addons: [], topperText: "" })}>
                {ar ? "لا، الكيك فقط" : "Just the plain cake"} · {formatAED(priceFils * qty, locale)}
              </button>
              <button className="btn btn-primary" disabled={busy} onClick={() => setBrowse(true)}>
                {ar ? "نعم، تصفّح الإضافات" : "Yes, browse add-ons"}
              </button>
            </div>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          {ar ? `${name} — يمكنك إضافة توبر أو شموع أو زهور طبيعية أو شوكولاتة. إليك بعض الأفكار:` : `${name} can be finished with a topper, candles, fresh flowers or chocolates. Here is how it could look:`}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((u) => (
            <div key={u} className="relative aspect-square overflow-hidden bg-cream-100">
              <Image src={u} alt="" fill sizes="240px" className="object-cover" />
            </div>
          ))}
        </div>
      </Modal>
    );

  return (
    <Modal
      title={ar ? "اختر الإضافات" : "Choose your add-ons"}
      onClose={onClose}
      footer={
        <div>
          {problem}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              <span className="text-muted">
                {ar ? "الكيك" : "Cake"} {formatAED(priceFils, locale)} + {ar ? "الإضافات" : "add-ons"} {formatAED(extra, locale)} ={" "}
              </span>
              <strong className="font-medium">{formatAED(priceFils + extra, locale)}</strong>
            </p>
            <button className="btn btn-primary" disabled={busy || !ready} onClick={() => onAdd({ addons, topperText })}>
              {ar ? "أضف إلى السلة" : "Add to basket"}
            </button>
          </div>
        </div>
      }
    >
      <p className="mb-5 text-sm text-muted">{ar ? "تُضاف إلى سلتك مع الكيك، وتُحسب فوق سعر الكيك الثابت." : "Add-ons go into your basket with the cake and are charged on top of its fixed price."}</p>
      <AddonCatalogue groups={groupsFor(true)} options={options} selected={addons} onToggle={(s) => setAddons((x) => toggleAddon(x, s))} locale={locale} topperText={topperText} onTopperText={setTopperText} />
    </Modal>
  );
}
