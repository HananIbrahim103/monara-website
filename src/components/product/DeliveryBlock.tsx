"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatAED } from "@/lib/money";
import { TruckIcon } from "../ui/Icons";

interface Est {
  served: boolean;
  feeFils: number;
  freeOverFils: number | null;
  cutoff: string | null;
  isPlaceholder: boolean;
  earliest: { date: string; sameDay: boolean; slots: { id: string; label: string }[] } | null;
}

export const EMIRATES = ["dubai", "abu_dhabi", "sharjah", "ajman"] as const;

export function formatDeliveryDate(date: string, locale: string, t: (k: string) => string) {
  const today = new Date(Date.now() + 4 * 3_600_000).toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 28 * 3_600_000).toISOString().slice(0, 10);
  if (date === today) return t("today");
  if (date === tomorrow) return t("tomorrow");
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-AE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/** Delivery estimator: emirate → earliest date, cutoff, fee, free threshold, time windows. */
export function DeliveryBlock({ productId }: { productId: string }) {
  const t = useTranslations("deliveryBlock");
  const te = useTranslations("emirates");
  const locale = useLocale();
  const [emirate, setEmirate] = useState<string>("dubai");
  const [est, setEst] = useState<Est | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("monarch.emirate");
      if (saved) setEmirate(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch("/api/delivery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ emirate, productIds: [productId] }) })
      .then((r) => r.json())
      .then((d) => alive && setEst(d))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [emirate, productId]);

  return (
    <section className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-5" aria-labelledby="delivery-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="delivery-h" className="flex items-center gap-2 font-display text-xl">
          <TruckIcon className="text-brass-600" /> {t("title")}
        </h2>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">{t("emirate")}</span>
          <select
            className="field !min-h-10 !w-auto !py-1.5 !text-sm"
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
      </div>
      <div className="mt-4 min-h-[88px] text-sm" aria-live="polite">
        {loading || !est ? (
          <p className="text-muted">{t("loading")}</p>
        ) : !est.served ? (
          <p className="text-[#9b2c2c]">{t("unavailable", { emirate: te(emirate) })}</p>
        ) : !est.earliest ? (
          <p className="text-muted">{t("noDate")}</p>
        ) : (
          <dl className="grid gap-2">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t("earliest")}</dt>
              <dd className="font-medium text-plum-700">{formatDeliveryDate(est.earliest.date, locale, t)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t("slots")}</dt>
              <dd dir="ltr" className="text-end">{est.earliest.slots.map((s) => s.label).join(" · ")}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t("fee", { fee: "" }).replace(/\s+$/, "")}</dt>
              <dd className="text-end">
                {formatAED(est.feeFils, locale)}
                {est.freeOverFils && <span className="block text-xs text-muted">{t("freeOver", { amount: formatAED(est.freeOverFils, locale) })}</span>}
              </dd>
            </div>
            <p className="mt-1 text-xs text-olive-800">{est.cutoff ? t("cutoff", { time: est.cutoff }) : t("noSameDay")}</p>
          </dl>
        )}
      </div>
    </section>
  );
}
