"use client";

import Image from "next/image";
import { useState } from "react";
import { formatAED } from "@/lib/money";
import { addonGroup, GROUP_LABEL, needsTopperText, type AddonGroup, type AddonOption } from "@/lib/cake-addons";
import { TOPPER_TEXT } from "@/lib/cake-visual";
import { CheckIcon } from "../ui/Icons";

/** Groups shown with photographs (public/images/addons/<slug>.jpg); the rest use small drawings. */
const PHOTO: AddonGroup[] = ["flowers", "chocolates", "fruits"];

/** Browsable add-on catalogue: tabs + picture cards with prices. Used for custom and ready-made cakes. */
export function AddonCatalogue({
  groups,
  options,
  selected,
  onToggle,
  locale,
  start,
  topperText,
  onTopperText,
}: {
  groups: AddonGroup[];
  options: AddonOption[];
  selected: string[];
  onToggle: (slug: string) => void;
  locale: string;
  start?: AddonGroup;
  topperText?: string;
  onTopperText?: (v: string) => void;
}) {
  const [tab, setTab] = useState<AddonGroup>(start ?? groups[0]);
  const ar = locale === "ar";
  return (
    <div>
      {groups.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2" role="tablist">
          {groups.map((g) => {
            const n = selected.filter((x) => addonGroup(x) === g).length;
            return (
              <button key={g} type="button" role="tab" aria-selected={tab === g} onClick={() => setTab(g)} className={`rounded-full border px-5 py-2 text-sm ${tab === g ? "border-olive-800 bg-olive-800 text-logo-cream" : "border-cream-300 hover:border-brass-500"}`}>
                {GROUP_LABEL[g][ar ? 1 : 0]}
                {n > 0 && ` (${n})`}
              </button>
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {options
          .filter((o) => addonGroup(o.slug) === tab)
          .map((o) => {
            const on = selected.includes(o.slug);
            return (
              <button key={o.slug} type="button" onClick={() => onToggle(o.slug)} className={`relative overflow-hidden rounded-xl border text-start transition ${on ? "border-olive-800 ring-2 ring-olive-800" : "border-cream-300 hover:border-brass-500"}`} aria-pressed={on}>
                {PHOTO.includes(tab) ? (
                  <div className="relative aspect-[4/3] bg-cream-50">
                    <Image src={`/images/addons/${o.slug}.jpg`} alt="" fill sizes="240px" className="object-cover" />
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-[radial-gradient(ellipse_at_center,#fffdf8,#efe6d3)]" dangerouslySetInnerHTML={{ __html: addonArt(o.slug) }} />
                )}
                <div className="p-3">
                  <p className="text-sm leading-snug text-ink">{o.name}</p>
                  <p className="mt-1 text-sm text-olive-800">+{formatAED(o.priceFils, locale)}</p>
                </div>
                {on && (
                  <span className="absolute end-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-olive-800 text-logo-cream">
                    <CheckIcon size={14} />
                  </span>
                )}
              </button>
            );
          })}
      </div>
      {onTopperText && needsTopperText(selected) && (
        <label className="mt-5 block max-w-sm">
          <span className="label">
            {ar ? "النص على التوبر" : "Text for your topper"} <span className="text-plum-600">*</span>
          </span>
          <input className="field" maxLength={30} value={topperText ?? ""} onChange={(e) => onTopperText(e.target.value)} placeholder={selected.includes("topper-number") ? "e.g. 30" : "e.g. Layla"} />
        </label>
      )}
      <p className="mt-5 text-xs text-muted">{ar ? "الأسعار تجريبية." : "Prices shown are sample prices."}</p>
    </div>
  );
}

/** Small catalogue illustrations for toppers and candles. */
function addonArt(slug: string) {
  const gold = "#B8913E";
  const svg = (inner: string) => `<svg viewBox="0 0 160 120" width="150" height="112" xmlns="http://www.w3.org/2000/svg">${inner}<rect x="30" y="98" width="100" height="10" rx="5" fill="#EFE6D3" stroke="#DCCDB4"/></svg>`;
  if (slug.startsWith("topper-")) {
    if (slug === "topper-floral-crown")
      return svg([0, 1, 2, 3, 4].map((k) => `<g transform="translate(${44 + k * 18} ${70 - Math.abs(k - 2) * 8})">${[0, 1, 2, 3, 4, 5].map((p) => `<circle cx="${Math.cos(p) * 6}" cy="${Math.sin(p) * 6}" r="5" fill="${["#E8C4BD", "#FBF6EA", "#C98B8B"][k % 3]}"/>`).join("")}<circle r="3" fill="#C9A24A"/></g>`).join(""));
    if (slug === "topper-butterflies")
      return svg([0, 1, 2].map((k) => `<g transform="translate(${56 + k * 24} ${58 - k * 8})" fill="${gold}"><ellipse cx="-6" rx="7" ry="11" transform="rotate(-20)"/><ellipse cx="6" rx="7" ry="11" transform="rotate(20)"/></g><line x1="${56 + k * 24}" y1="${68 - k * 8}" x2="${56 + k * 24}" y2="98" stroke="${gold}" stroke-width="1.5"/>`).join(""));
    const text = TOPPER_TEXT[slug] || "Topper";
    return svg(`<line x1="58" y1="62" x2="58" y2="98" stroke="${gold}" stroke-width="2"/><line x1="102" y1="62" x2="102" y2="98" stroke="${gold}" stroke-width="2"/><text x="80" y="60" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="${text.length > 12 ? 15 : 20}" fill="${gold}">${text.replace(/&/g, "&amp;")}</text>`);
  }
  if (slug === "candle-number-gold") return svg(`<text x="80" y="96" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="56" fill="#C9A24A" stroke="#8A6A3A">21</text><path d="M80 30 q6 8 0 14 q-6-6 0-14Z" fill="#F2A33A"/>`);
  const cfg: Record<string, { n: number; h: number; c: string; spark?: boolean }> = {
    "candle-classic": { n: 6, h: 40, c: "#E8C4BD" },
    "candle-tall-taper": { n: 3, h: 64, c: "#FBF6EA" },
    "candle-spiral-gold": { n: 5, h: 44, c: "#C9A24A" },
    "candle-pearl": { n: 5, h: 40, c: "#F4F1EA" },
    "candle-sparkler": { n: 3, h: 50, c: "#9AA0A6", spark: true },
  };
  const k = cfg[slug] ?? cfg["candle-classic"];
  return svg(
    Array.from({ length: k.n }, (_, i) => {
      const x = 80 + (i - (k.n - 1) / 2) * 16;
      const top = 98 - k.h;
      return `<rect x="${x - 3}" y="${top}" width="6" height="${k.h}" rx="2" fill="${k.c}" stroke="#A39182" stroke-width=".6"/>${k.spark ? `<g stroke="#F2C94C" stroke-width="1.5"><line x1="${x}" y1="${top}" x2="${x - 8}" y2="${top - 10}"/><line x1="${x}" y1="${top}" x2="${x + 8}" y2="${top - 10}"/><line x1="${x}" y1="${top}" x2="${x}" y2="${top - 13}"/></g>` : `<path d="M${x} ${top - 14} q5 7 0 12 q-5-5 0-12Z" fill="#F2A33A"/>`}`;
    }).join(""),
  );
}
