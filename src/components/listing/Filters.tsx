"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { ChevronIcon, CloseIcon } from "../ui/Icons";

export interface Facet {
  slug: string;
  name: string;
  count: number;
}

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

/** Shared URL-state helper for the sidebar and the sort control. */
function useQuery() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const replace = (next: URLSearchParams) => start(() => router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false }));
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    replace(next);
  };
  return { sp, pending, update, clear: () => replace(new URLSearchParams(sp.get("sort") ? { sort: sp.get("sort")! } : {})) };
}

/** Sort control: square outlined box on the right of the toolbar. */
export function SortSelect() {
  const t = useTranslations("category");
  const { sp, update } = useQuery();
  return (
    <select
      className="h-11 w-full max-w-[200px] cursor-pointer rounded-none border border-ink/40 bg-cream-50 px-3 text-[0.72rem] uppercase tracking-[0.1em] text-ink"
      aria-label={t("sort")}
      value={sp.get("sort") ?? "featured"}
      onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })}
    >
      <option value="featured">{t("sortFeatured")}</option>
      <option value="price_asc">{t("sortPriceAsc")}</option>
      <option value="price_desc">{t("sortPriceDesc")}</option>
      <option value="new">{t("sortNew")}</option>
    </select>
  );
}

/**
 * "Filters" button that opens a full-height, square-edged panel from the left,
 * in the same beige as the page background: Category · Occasion · Price.
 */
export function FilterDrawer({ categories, occasions, priceMin, priceMax, resultCount }: { categories: Facet[]; occasions: Facet[]; priceMin: number; priceMax: number; resultCount: number }) {
  const t = useTranslations("category");
  const { sp, pending, update, clear } = useQuery();
  const [drawer, setDrawer] = useState(false);
  const active = ["cat", "occ", "min", "max"].filter((k) => sp.get(k)).length;

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawer]);

  const toggle = (key: "cat" | "occ", slug: string) => {
    const cur = list(sp.get(key));
    const next = cur.includes(slug) ? cur.filter((x) => x !== slug) : [...cur, slug];
    update({ [key]: next.length ? next.join(",") : null });
  };

  return (
    <>
      <button className="flex h-11 w-full max-w-[200px] items-center justify-between rounded-none border border-ink/40 bg-cream-50 px-4 text-[0.72rem] uppercase tracking-[0.1em] text-ink hover:border-ink" onClick={() => setDrawer(true)} aria-expanded={drawer} aria-haspopup="dialog">
        <span>
          {t("filters")}
          {active > 0 && ` (${active})`}
        </span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z" />
        </svg>
      </button>

      {drawer &&
        createPortal(
          <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={t("filters")}>
            <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
            <div className={`absolute inset-y-0 start-0 flex h-dvh w-full flex-col bg-cream-50 text-ink sm:w-[420px] ${pending ? "opacity-95" : ""}`} aria-busy={pending}>
              <div className="flex items-center justify-between border-b border-ink/15 px-6 py-5">
                <p className="text-sm uppercase tracking-[0.14em]">{t("filters")}</p>
                <button className="p-1 text-ink hover:text-olive-800" onClick={() => setDrawer(false)} aria-label={t("close")} autoFocus>
                  <CloseIcon />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6">
                {categories.length > 0 && (
                  <Group title={t("category")} defaultOpen>
                    {categories.map((c) => (
                      <Check key={c.slug} label={c.name} count={c.count} checked={list(sp.get("cat")).includes(c.slug)} onChange={() => toggle("cat", c.slug)} />
                    ))}
                  </Group>
                )}
                {priceMax > priceMin && (
                  <Group title={t("price")} defaultOpen>
                    <PriceSlider
                      floor={priceMin}
                      ceil={priceMax}
                      value={[Number(sp.get("min") ?? priceMin), Number(sp.get("max") ?? priceMax)]}
                      onCommit={([lo, hi]) => update({ min: lo > priceMin ? String(lo) : null, max: hi < priceMax ? String(hi) : null })}
                    />
                  </Group>
                )}
                {occasions.length > 0 && (
                  <Group title={t("occasion")} defaultOpen={list(sp.get("occ")).length > 0}>
                    {occasions.map((o) => (
                      <Check key={o.slug} label={o.name} count={o.count} checked={list(sp.get("occ")).includes(o.slug)} onChange={() => toggle("occ", o.slug)} />
                    ))}
                  </Group>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-ink/15 p-5">
                <button className="rounded-none border border-ink/40 py-3.5 text-[0.72rem] uppercase tracking-[0.14em] hover:border-ink disabled:opacity-40" onClick={clear} disabled={!active}>
                  {t("clearAll")}
                </button>
                <button className="rounded-none bg-olive-700 py-3.5 text-[0.72rem] uppercase tracking-[0.14em] text-logo-cream hover:bg-olive-800" onClick={() => setDrawer(false)}>
                  {t("viewItems", { count: resultCount })}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function Group({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  return (
    <div className="border-b border-ink/15 py-5 last:border-0">
      <button className="flex w-full items-center justify-between py-1 text-start" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="text-sm uppercase tracking-[0.1em]">{title}</span>
        <ChevronIcon size={16} className={`text-ink/60 transition-transform ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>
      {open && <div className="mt-3 grid gap-1">{children}</div>}
    </div>
  );
}

function Check({ label, count, checked, onChange }: { label: string; count: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-2 text-sm hover:text-olive-800">
      <span>{label}</span>
      <span className="flex items-center gap-3 text-xs text-muted">
        ({count})
        <input type="checkbox" className="h-4 w-4 rounded-none accent-olive-700" checked={checked} onChange={onChange} />
      </span>
    </label>
  );
}

/** Two-handle price range slider (AED). Commits to the URL when a handle is released. */
function PriceSlider({ floor, ceil, value, onCommit }: { floor: number; ceil: number; value: [number, number]; onCommit: (v: [number, number]) => void }) {
  const t = useTranslations("category");
  const [lo, setLo] = useState(Math.max(floor, Math.min(value[0], ceil)));
  const [hi, setHi] = useState(Math.min(ceil, Math.max(value[1], floor)));
  useEffect(() => {
    setLo(Math.max(floor, Math.min(value[0], ceil)));
    setHi(Math.min(ceil, Math.max(value[1], floor)));
  }, [value[0], value[1], floor, ceil]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = ceil - floor > 2000 ? 50 : ceil - floor > 400 ? 10 : 5;
  const pct = (v: number) => ((v - floor) / (ceil - floor)) * 100;
  const commit = () => onCommit([lo, hi]);
  const thumb =
    "pointer-events-none absolute inset-x-0 top-1/2 h-0 w-full -translate-y-1/2 appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-olive-700 [&::-webkit-slider-thumb]:bg-cream-50 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-olive-700 [&::-moz-range-thumb]:bg-cream-50";
  return (
    <div className="pb-2">
      <div className="flex justify-between gap-3 text-xs">
        <span className="border border-ink/30 px-3 py-1.5">AED {lo.toLocaleString("en")}</span>
        <span className="border border-ink/30 px-3 py-1.5">AED {hi.toLocaleString("en")}</span>
      </div>
      <div className="relative mt-5 h-5" dir="ltr">
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-ink/25" />
        <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-olive-700" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
        <input
          type="range"
          className={thumb}
          min={floor}
          max={ceil}
          step={step}
          value={lo}
          aria-label={`${t("price")} min`}
          onChange={(e) => setLo(Math.min(Number(e.target.value), hi - step))}
          onPointerUp={commit}
          onKeyUp={commit}
        />
        <input
          type="range"
          className={thumb}
          min={floor}
          max={ceil}
          step={step}
          value={hi}
          aria-label={`${t("price")} max`}
          onChange={(e) => setHi(Math.max(Number(e.target.value), lo + step))}
          onPointerUp={commit}
          onKeyUp={commit}
        />
      </div>
    </div>
  );
}
