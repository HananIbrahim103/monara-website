"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { AskWhatsApp } from "../site/Contact";
import { track, useSite } from "../site/SiteProvider";
import { CheckIcon } from "../ui/Icons";
import { telLink } from "@/lib/contact";

const CITIES = ["dubai", "abu_dhabi", "sharjah", "ajman", "other"];
const BRANDING = ["Logo ribbon", "Branded sleeve", "Gift card", "Insert card", "Custom box", "Sticker", "Colour-matched packaging"];
const OCCASIONS = ["Client appreciation", "Employee welcome", "Recognition / milestone", "Conference / event", "Product launch", "VIP / delegation visit", "Ramadan / Eid", "UAE National Day", "Christmas / New Year", "Diwali", "Other"];

export function QuoteForm({ product }: { product?: string }) {
  const t = useTranslations("quote");
  const te = useTranslations("emirates");
  const tc = useTranslations("contact");
  const { contact } = useSite();
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  const [ref, setRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("sending");
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/quotes", { method: "POST", body: fd });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setRef(d.reference);
      track("quote_submitted", { quantity: fd.get("quantity"), budget: fd.get("budgetPerGift") });
    } else {
      setState("error");
      setError(d.error === "file_too_large" ? "File is larger than 8 MB." : d.error === "unsupported_file" ? "Please upload PNG, JPG or PDF." : null);
    }
  };

  if (ref)
    return (
      <div className="rounded-xl bg-olive-100 p-8 text-olive-900" role="status">
        <p className="flex items-center gap-3 font-display text-3xl">
          <CheckIcon /> {t("success", { ref })}
        </p>
        <p className="mt-3">{t("successNext")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <AskWhatsApp label={tc("whatsapp")} className="btn btn-primary" />
          <a href={telLink(contact.phoneCorporate)} className="btn btn-outline">
            {tc("call")}
          </a>
          {contact.calendlyUrl && (
            <a href={contact.calendlyUrl} className="btn btn-outline" target="_blank" rel="noopener">
              {tc("consultation")}
            </a>
          )}
        </div>
      </div>
    );

  const req = <span aria-hidden>*</span>;
  return (
    <form onSubmit={submit} className="relative grid gap-5 sm:grid-cols-2" encType="multipart/form-data">
      <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />
      {product && <input type="hidden" name="product" value={product} />}
      <label>
        <span className="label">{t("company")} {req}</span>
        <input name="companyName" required className="field" autoComplete="organization" />
      </label>
      <label>
        <span className="label">{t("contact")} {req}</span>
        <input name="contactName" required className="field" autoComplete="name" />
      </label>
      <label>
        <span className="label">{t("role")}</span>
        <input name="role" className="field" autoComplete="organization-title" />
      </label>
      <label>
        <span className="label">{t("email")} {req}</span>
        <input name="email" type="email" required className="field" autoComplete="email" dir="ltr" />
      </label>
      <label>
        <span className="label">{t("phone")} {req}</span>
        <input name="phone" type="tel" required className="field" autoComplete="tel" dir="ltr" placeholder="+971 / +44 / +1 …" />
      </label>
      <label>
        <span className="label">{t("occasion")}</span>
        <select name="occasion" className="field">
          {OCCASIONS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="label">{t("budget")}</span>
        <select name="budgetPerGift" className="field">
          <option value="">—</option>
          <option>Under 150</option>
          <option>150–300</option>
          <option>300–600</option>
          <option>600–1,500</option>
          <option>1,500+ / VIP</option>
        </select>
      </label>
      <label>
        <span className="label">{t("quantity")}</span>
        <input name="quantity" type="number" min={1} className="field" inputMode="numeric" />
      </label>
      <label>
        <span className="label">{t("date")}</span>
        <input name="deliveryDate" type="date" className="field" />
      </label>
      <fieldset>
        <legend className="label">{t("cities")}</legend>
        <div className="flex flex-wrap gap-2">
          {CITIES.map((c) => (
            <label key={c} className="flex items-center gap-2 rounded-full border border-cream-300 px-3 py-2 text-sm has-[:checked]:border-olive-800 has-[:checked]:text-olive-800">
              <input type="checkbox" name="cities" value={c} className="accent-olive-800" /> {c === "other" ? "Other" : te(c)}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="sm:col-span-2">
        <legend className="label">{t("branding")}</legend>
        <div className="flex flex-wrap gap-2">
          {BRANDING.map((b) => (
            <label key={b} className="flex items-center gap-2 rounded-full border border-cream-300 px-3 py-2 text-sm has-[:checked]:border-olive-800 has-[:checked]:text-olive-800">
              <input type="checkbox" name="brandingNeeds" value={b} className="accent-olive-800" /> {b}
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        <span className="label">{t("logo")}</span>
        <input name="logo" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="field file:me-3 file:rounded-full file:border-0 file:bg-cream-200 file:px-3 file:py-1" />
      </label>
      <label>
        <span className="label">{t("dietary")}</span>
        <input name="dietaryNeeds" className="field" placeholder="Halal, alcohol-free, nut-free…" />
      </label>
      <label className="sm:col-span-2">
        <span className="label">{t("notes")}</span>
        <textarea name="notes" rows={4} className="field" />
      </label>
      <label className="flex items-start gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="consent" required className="mt-1 accent-olive-700" /> {t("consent")}
      </label>
      {state === "error" && (
        <p className="text-sm text-[#9b2c2c] sm:col-span-2" role="alert">
          {error ?? "Something went wrong — please check the form or contact us."}
        </p>
      )}
      <button className="btn btn-primary sm:col-span-2 sm:justify-self-start" disabled={state === "sending"}>
        {state === "sending" ? t("sending") : t("submit")}
      </button>
    </form>
  );
}
