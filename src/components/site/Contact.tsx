"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { onlineStatus } from "@/lib/hours";
import { mailLink, telLink, waLink } from "@/lib/contact";
import { track, useSite } from "./SiteProvider";
import { BuildingIcon, CalendarIcon, ChatIcon, CloseIcon, MailIcon, PhoneIcon, WhatsAppIcon } from "../ui/Icons";
import { CallbackForm } from "../forms/LeadForms";

/** Live "We're online / reply within X" indicator, driven by configured hours. */
export function OnlineIndicator({ className = "" }: { className?: string }) {
  const { hours } = useSite();
  const t = useTranslations();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <span className={className}>&nbsp;</span>;
  const s = onlineStatus(now, hours);
  const days = t.raw("days") as string[];
  const label = s.online
    ? t("contact.online", { minutes: s.replyWithinMinutes })
    : t("contact.offline", {
        when: "nextOpenTime" in s && s.nextOpenTime ? (s.sameDay ? t("contact.offlineToday", { time: s.nextOpenTime }) : t("contact.offlineDay", { day: days[s.nextOpenDay!], time: s.nextOpenTime })) : "",
      });
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} role="status">
      <span className={`h-2 w-2 rounded-full ${s.online ? "bg-[#6f8f4e] shadow-[0_0_0_3px_rgba(111,143,78,.2)]" : "bg-brass-500"}`} aria-hidden />
      {label}
    </span>
  );
}

function useWaMessage() {
  const t = useTranslations("contact");
  const { contactContext } = useSite();
  const path = usePathname();
  return useMemo(() => {
    if (contactContext) return t("waProduct", { name: contactContext.name, url: contactContext.url });
    if (path.startsWith("/corporate")) return t("waCorporate");
    if (path.startsWith("/cart") || path.startsWith("/checkout")) return t("waCart");
    return t("waGeneral");
  }, [contactContext, path, t]);
}

/** Small panel opened by the header "Contact" button. */
export function ContactPanel() {
  const { contactPanelOpen: open, setContactPanelOpen, contact } = useSite();
  const t = useTranslations("contact");
  const msg = useWaMessage();
  const path = usePathname();
  const corporate = path.startsWith("/corporate");
  const [mode, setMode] = useState<"menu" | "callback">("menu");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setMode("menu");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setContactPanelOpen(false);
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-contact-trigger]")) setContactPanelOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    ref.current?.querySelector<HTMLElement>("a,button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, setContactPanelOpen]);

  if (!open) return null;
  const wa = corporate ? contact.whatsappCorporate : contact.whatsapp;
  const phone = corporate ? contact.phoneCorporate : contact.phone;
  const email = corporate ? contact.emailCorporate : contact.email;
  const item = "flex items-center gap-3 rounded-xl px-3 py-3 text-[0.95rem] text-ink transition hover:bg-cream-100";

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={t("title")}
      className="reveal fixed inset-x-3 top-[calc(var(--header-h)+8px)] z-[60] rounded-2xl border border-cream-300 bg-[#fffdf8] p-4 shadow-[0_30px_80px_-30px_rgba(51,13,26,.45)] sm:absolute sm:inset-x-auto sm:end-0 sm:top-[calc(100%+10px)] sm:w-[360px]"
    >
      <div className="mb-2 flex items-start justify-between gap-3 px-1">
        <div>
          <p className="font-display text-2xl">{t("title")}</p>
          <OnlineIndicator className="mt-1 text-xs text-muted" />
        </div>
        <button onClick={() => setContactPanelOpen(false)} className="rounded-full p-2 hover:bg-cream-100" aria-label="Close">
          <CloseIcon size={18} />
        </button>
      </div>
      <div className="hairline my-3" />
      {mode === "menu" ? (
        <ul className="grid gap-0.5">
          <li>
            <a className={item} href={waLink(wa, msg)} target="_blank" rel="noopener" onClick={() => track("contact_click", { channel: "whatsapp", where: "panel" })}>
              <WhatsAppIcon className="text-olive-700" /> {t("whatsapp")}
            </a>
          </li>
          <li>
            <a className={item} href={telLink(phone)} onClick={() => track("contact_click", { channel: "call", where: "panel" })}>
              <PhoneIcon className="text-olive-700" /> {t("call")} <span className="ms-auto text-sm text-muted" dir="ltr">{phone}</span>
            </a>
          </li>
          <li>
            <a className={item} href={mailLink(email, "Gifting enquiry", msg)} onClick={() => track("contact_click", { channel: "email", where: "panel" })}>
              <MailIcon className="text-olive-700" /> {t("email")}
            </a>
          </li>
          <li>
            <button className={`${item} w-full text-start`} onClick={() => setMode("callback")}>
              <PhoneIcon className="text-olive-700" /> {t("callback")}
            </button>
          </li>
          <li>
            {contact.calendlyUrl ? (
              <a className={item} href={contact.calendlyUrl} target="_blank" rel="noopener" onClick={() => track("contact_click", { channel: "consultation" })}>
                <CalendarIcon className="text-olive-700" /> {t("consultation")}
              </a>
            ) : (
              <Link className={item} href="/contact?topic=consultation#callback" onClick={() => setContactPanelOpen(false)}>
                <CalendarIcon className="text-olive-700" /> {t("consultation")}
              </Link>
            )}
          </li>
          <li>
            <Link className={item} href="/corporate/quote" onClick={() => setContactPanelOpen(false)}>
              <BuildingIcon className="text-olive-700" /> {t("corporateQuote")}
            </Link>
          </li>
        </ul>
      ) : (
        <CallbackForm compact onDone={() => setTimeout(() => setContactPanelOpen(false), 2500)} />
      )}
      {contact.isPlaceholder && <p className="mt-3 px-1 text-[0.7rem] text-muted">{t("placeholderNote")}</p>}
    </div>
  );
}

/**
 * Persistent quick contact:
 *  - desktop: a sticky WhatsApp button bottom-right (minimisable)
 *  - mobile: a compact bottom bar (WhatsApp · Call · Email), minimisable
 */
export function QuickContact() {
  const { contact } = useSite();
  const t = useTranslations("contact");
  const msg = useWaMessage();
  const locale = useLocale();
  const path = usePathname();
  const [minimised, setMinimised] = useState(false);
  useEffect(() => {
    try {
      setMinimised(sessionStorage.getItem("monarch.qc.min") === "1");
    } catch {
      /* ignore */
    }
  }, []);
  const setMin = (v: boolean) => {
    setMinimised(v);
    try {
      sessionStorage.setItem("monarch.qc.min", v ? "1" : "0");
    } catch {
      /* ignore */
    }
  };
  const corporate = path.startsWith("/corporate");
  const wa = waLink(corporate ? contact.whatsappCorporate : contact.whatsapp, msg);
  const hideBar = path.startsWith("/checkout");

  return (
    <>
      {/* Desktop floating WhatsApp */}
      <div className="fixed bottom-6 end-6 z-50 hidden items-center gap-2 md:flex">
        {!minimised ? (
          <>
            <button onClick={() => setMin(true)} className="rounded-full bg-[#fffdf8]/90 p-1.5 text-muted shadow ring-1 ring-cream-300 backdrop-blur hover:text-ink" aria-label={t("minimise")}>
              <CloseIcon size={14} />
            </button>
            <a
              href={wa}
              target="_blank"
              rel="noopener"
              onClick={() => track("contact_click", { channel: "whatsapp", where: "floating" })}
              className="group flex items-center gap-3 rounded-full bg-olive-700 py-3 ps-4 pe-5 text-logo-cream shadow-[0_18px_40px_-16px_rgba(51,59,38,.7)] transition hover:bg-olive-800"
            >
              <WhatsAppIcon size={22} />
              <span className="text-[0.8rem] tracking-[0.12em] uppercase">{t("whatsapp")}</span>
            </a>
          </>
        ) : (
          <button
            onClick={() => setMin(false)}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-olive-700 text-logo-cream shadow-lg hover:bg-olive-800"
            aria-label={t("expand")}
          >
            <ChatIcon size={20} />
          </button>
        )}
      </div>

      {/* Mobile bottom bar */}
      {!hideBar && (
        <div className="fixed inset-x-0 bottom-0 z-50 md:hidden" dir={locale === "ar" ? "rtl" : "ltr"}>
          {!minimised ? (
            <nav aria-label={t("title")} className="mx-3 mb-3 flex items-stretch overflow-hidden rounded-2xl bg-olive-700 text-logo-cream shadow-[0_14px_40px_-12px_rgba(51,59,38,.8)]">
              <a href={wa} target="_blank" rel="noopener" onClick={() => track("contact_click", { channel: "whatsapp", where: "mobile_bar" })} className="flex flex-1 items-center justify-center gap-2 py-3.5 text-[0.78rem] uppercase tracking-[0.12em]">
                <WhatsAppIcon size={20} /> {t("whatsapp")}
              </a>
              <span className="my-3 w-px bg-logo-cream/25" />
              <a href={telLink(contact.phone)} onClick={() => track("contact_click", { channel: "call", where: "mobile_bar" })} className="flex flex-1 items-center justify-center gap-2 py-3.5 text-[0.78rem] uppercase tracking-[0.12em]">
                <PhoneIcon size={18} /> {t("call")}
              </a>
              <span className="my-3 w-px bg-logo-cream/25" />
              <a href={mailLink(contact.email, "Gifting enquiry")} onClick={() => track("contact_click", { channel: "email", where: "mobile_bar" })} className="flex flex-1 items-center justify-center gap-2 py-3.5 text-[0.78rem] uppercase tracking-[0.12em]">
                <MailIcon size={18} /> {t("email")}
              </a>
              <button onClick={() => setMin(true)} className="px-3 text-logo-cream/70" aria-label={t("minimise")}>
                <CloseIcon size={14} />
              </button>
            </nav>
          ) : (
            <button onClick={() => setMin(false)} className="mb-4 ms-auto me-4 flex h-12 w-12 items-center justify-center rounded-full bg-olive-700 text-logo-cream shadow-lg" aria-label={t("expand")}>
              <ChatIcon size={20} />
            </button>
          )}
        </div>
      )}
    </>
  );
}

/** Inline "Ask about this gift" / contextual WhatsApp CTA. */
export function AskWhatsApp({ label, className = "btn btn-outline text-olive-800" }: { label?: string; className?: string }) {
  const { contact } = useSite();
  const t = useTranslations("contact");
  const msg = useWaMessage();
  return (
    <a href={waLink(contact.whatsapp, msg)} target="_blank" rel="noopener" className={className} onClick={() => track("contact_click", { channel: "whatsapp", where: "inline" })}>
      <WhatsAppIcon size={18} /> {label ?? t("askAboutGift")}
    </a>
  );
}
