"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { CheckIcon } from "../ui/Icons";

async function submitLead(payload: Record<string, unknown>) {
  const res = await fetch("/api/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, pageUrl: location.href, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "failed");
}

function useLeadSubmit(kind: string, onDone?: () => void) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (fd.get("company_website")) return; // honeypot
    setState("sending");
    try {
      await submitLead({ kind, ...Object.fromEntries(fd.entries()), consent: fd.get("consent") === "on" });
      setState("done");
      onDone?.();
    } catch {
      setState("error");
    }
  };
  return { state, submit };
}

const Honeypot = () => (
  <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />
);

function Done({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-3 rounded-xl bg-olive-100 px-4 py-3 text-olive-900" role="status">
      <CheckIcon /> {text}
    </p>
  );
}

export function CallbackForm({ compact, onDone }: { compact?: boolean; onDone?: () => void }) {
  const t = useTranslations("lead");
  const tc = useTranslations("common");
  const { state, submit } = useLeadSubmit("callback", onDone);
  if (state === "done") return <Done text={t("sent")} />;
  return (
    <form onSubmit={submit} className={`relative grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`} id="callback">
      {!compact && <h3 className="text-2xl sm:col-span-2">{t("callbackTitle")}</h3>}
      <Honeypot />
      <label>
        <span className="label">{t("name")}</span>
        <input name="name" required className="field" autoComplete="name" />
      </label>
      <label>
        <span className="label">{t("phone")}</span>
        <input name="phone" required className="field" type="tel" autoComplete="tel" dir="ltr" placeholder="+971" />
      </label>
      <label>
        <span className="label">{t("preferredTime")}</span>
        <select name="preferredTime" className="field">
          <option>09:00 – 12:00</option>
          <option>12:00 – 15:00</option>
          <option>15:00 – 18:00</option>
          <option>18:00 – 21:00</option>
        </select>
      </label>
      <label>
        <span className="label">{t("topic")}</span>
        <select name="topic" className="field">
          <option value="corporate">Corporate gifting</option>
          <option value="personal">Personal gift</option>
          <option value="custom_cake">Custom cake</option>
          <option value="order">Existing order</option>
        </select>
      </label>
      <input type="hidden" name="consent" value="on" />
      <button className="btn btn-primary sm:col-span-2" disabled={state === "sending"}>
        {state === "sending" ? tc("loading") : t("send")}
      </button>
      {state === "error" && <p className="text-sm text-[#9b2c2c] sm:col-span-2">{tc("error")}</p>}
    </form>
  );
}

export function ContactForm({ defaultDesk = "personal" }: { defaultDesk?: string }) {
  const t = useTranslations("lead");
  const tc = useTranslations("common");
  const tContact = useTranslations("contact");
  const { state, submit } = useLeadSubmit("contact");
  if (state === "done") return <Done text={t("sent")} />;
  return (
    <form onSubmit={submit} className="relative grid gap-4 sm:grid-cols-2">
      <Honeypot />
      <label>
        <span className="label">{t("name")}</span>
        <input name="name" required className="field" autoComplete="name" />
      </label>
      <label>
        <span className="label">{t("email")}</span>
        <input name="email" type="email" required className="field" autoComplete="email" dir="ltr" />
      </label>
      <label>
        <span className="label">{t("phone")}</span>
        <input name="phone" type="tel" className="field" autoComplete="tel" dir="ltr" />
      </label>
      <label>
        <span className="label">{t("desk")}</span>
        <select name="desk" className="field" defaultValue={defaultDesk}>
          <option value="corporate">{tContact("corporateDesk")}</option>
          <option value="personal">{tContact("personalDesk")}</option>
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className="label">{t("message")}</span>
        <textarea name="message" required rows={5} className="field" />
      </label>
      <input type="hidden" name="consent" value="on" />
      <button className="btn btn-primary sm:col-span-2 sm:justify-self-start" disabled={state === "sending"}>
        {state === "sending" ? tc("loading") : t("send")}
      </button>
      {state === "error" && <p className="text-sm text-[#9b2c2c]">{tc("error")}</p>}
    </form>
  );
}

export function NewsletterForm() {
  const t = useTranslations("lead");
  const tc = useTranslations("common");
  const { state, submit } = useLeadSubmit("newsletter");
  if (state === "done") return <Done text={t("sent")} />;
  return (
    <form onSubmit={submit} className="relative grid gap-3">
      <Honeypot />
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="nl-email">
          {t("email")}
        </label>
        <input id="nl-email" name="email" type="email" required placeholder={t("email")} className="field !border-logo-cream/30 !bg-transparent !text-logo-cream placeholder:text-logo-cream/60" dir="ltr" />
        <button className="btn btn-cream shrink-0" disabled={state === "sending"}>
          {t("subscribe")}
        </button>
      </div>
      <label className="flex items-start gap-2 text-xs text-logo-cream/80">
        <input type="checkbox" name="consent" required className="mt-0.5 accent-brass-300" /> {t("newsletterConsent")}
      </label>
      {state === "error" && <p className="text-sm text-blush">{tc("error")}</p>}
    </form>
  );
}
