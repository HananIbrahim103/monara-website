"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";

export function Filters({ occasions, showAudience = true }: { occasions: { slug: string; name: string }[]; showAudience?: boolean }) {
  const t = useTranslations("category");
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(sp.toString());
    if (value && next.get(key) !== value) next.set(key, value);
    else next.delete(key);
    start(() => router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false }));
  };

  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-[0.8rem] transition ${active ? "border-plum-700 bg-plum-700 text-logo-cream" : "border-cream-300 bg-[#fffdf8] text-ink hover:border-brass-500"}`;
  const budgets = ["u150", "150-300", "300-600", "600-1500", "vip"];
  const any = ["budget", "audience", "occasion", "dietary"].some((k) => sp.get(k));

  return (
    <div className={`flex flex-col gap-4 transition-opacity ${pending ? "opacity-60" : ""}`} aria-busy={pending}>
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t("budget")}>
        <span className="eyebrow me-1 shrink-0 text-muted">{t("budget")}</span>
        {budgets.map((b) => (
          <button key={b} className={chip(sp.get("budget") === b)} onClick={() => set("budget", b)} aria-pressed={sp.get("budget") === b}>
            {t(`budgets.${b}`)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {showAudience && (
          <div className="flex gap-2" role="group" aria-label={t("audience")}>
            {(["corporate", "personal"] as const).map((a) => (
              <button key={a} className={chip(sp.get("audience") === a)} onClick={() => set("audience", a)} aria-pressed={sp.get("audience") === a}>
                {t(a)}
              </button>
            ))}
          </div>
        )}
        <button className={chip(sp.get("dietary") === "alcohol_free")} onClick={() => set("dietary", "alcohol_free")} aria-pressed={sp.get("dietary") === "alcohol_free"}>
          Alcohol-free
        </button>
        {occasions.length > 0 && (
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">{t("occasion")}</span>
            <select className="field !min-h-10 !w-auto !py-2 !text-sm" value={sp.get("occasion") ?? ""} onChange={(e) => set("occasion", e.target.value || null)}>
              <option value="">{t("occasion")}</option>
              {occasions.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="ms-auto flex items-center gap-2 text-sm">
          <span className="text-muted">{t("sort")}</span>
          <select className="field !min-h-10 !w-auto !py-2 !text-sm" value={sp.get("sort") ?? "featured"} onChange={(e) => set("sort", e.target.value === "featured" ? null : e.target.value)}>
            <option value="featured">{t("sortFeatured")}</option>
            <option value="price_asc">{t("sortPriceAsc")}</option>
            <option value="price_desc">{t("sortPriceDesc")}</option>
            <option value="new">{t("sortNew")}</option>
          </select>
        </label>
        {any && (
          <button className="text-xs uppercase tracking-[0.16em] text-plum-700 underline underline-offset-4" onClick={() => start(() => router.replace(pathname, { scroll: false }))}>
            {t("clear")}
          </button>
        )}
      </div>
    </div>
  );
}
