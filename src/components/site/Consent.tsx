"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

const KEY = "monarch.consent";
type Consent = { essential: true; analytics: boolean; marketing: boolean; at: string };

function loadGA(id: string) {
  if (document.getElementById("ga4")) return;
  const s = document.createElement("script");
  s.id = "ga4";
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(s);
  const w = window as unknown as { dataLayer: unknown[]; gtag: (...a: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", id, { anonymize_ip: true });
}

/** Granular cookie consent (PDPL/GDPR-conscious). Analytics/marketing load only after opt-in. */
export function ConsentBanner({ gaId }: { gaId?: string }) {
  const t = useTranslations("consent");
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    let saved: Consent | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    } catch {
      /* ignore */
    }
    if (!saved) setOpen(true);
    else if (saved.analytics && gaId) loadGA(gaId);
    const reopen = () => {
      setCustom(true);
      setAnalytics(Boolean(saved?.analytics));
      setMarketing(Boolean(saved?.marketing));
      setOpen(true);
    };
    window.addEventListener("consent:open", reopen);
    return () => window.removeEventListener("consent:open", reopen);
  }, [gaId]);

  const save = (a: boolean, m: boolean) => {
    const v: Consent = { essential: true, analytics: a, marketing: m, at: new Date().toISOString() };
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      /* ignore */
    }
    if (a && gaId) loadGA(gaId);
    setOpen(false);
  };

  if (!open) return null;
  return (
    <div role="dialog" aria-label={t("title")} className="reveal fixed bottom-24 start-3 z-[55] max-w-md rounded-2xl border border-cream-300 bg-[#fffdf8] p-5 shadow-2xl md:bottom-6 md:start-6">
      <p className="font-display text-xl">{t("title")}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("text")}</p>
      {custom && (
        <div className="mt-4 grid gap-2 text-sm">
          <label className="flex items-center gap-3">
            <input type="checkbox" checked disabled className="accent-olive-700" /> {t("essential")}
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="accent-olive-700" /> {t("analytics")}
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="accent-olive-700" /> {t("marketing")}
          </label>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {custom ? (
          <button className="btn btn-primary !min-h-10 !py-2" onClick={() => save(analytics, marketing)}>
            {t("save")}
          </button>
        ) : (
          <>
            <button className="btn btn-primary !min-h-10 !py-2" onClick={() => save(true, true)}>
              {t("acceptAll")}
            </button>
            <button className="btn btn-outline !min-h-10 !py-2 text-ink" onClick={() => save(false, false)}>
              {t("rejectAll")}
            </button>
            <button className="px-3 text-xs uppercase tracking-[0.15em] text-muted underline-offset-4 hover:underline" onClick={() => setCustom(true)}>
              {t("customise")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function CookiePreferencesLink({ label }: { label: string }) {
  return (
    <button className="underline-offset-4 hover:underline" onClick={() => window.dispatchEvent(new Event("consent:open"))}>
      {label}
    </button>
  );
}
