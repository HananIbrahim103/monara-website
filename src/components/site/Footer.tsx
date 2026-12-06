import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { mailLink, telLink, waLink } from "@/lib/contact";
import { Ornament, Wordmark } from "../brand/Wordmark";
import { NewsletterForm } from "../forms/LeadForms";
import { CookiePreferencesLink } from "./Consent";
import { WhatsAppIcon } from "../ui/Icons";

export async function Footer() {
  const t = await getTranslations();
  const locale = await getLocale();
  const s = await getSettings();
  const c = s.contact;
  const col = "grid gap-2.5 text-[0.92rem] text-logo-cream/80";
  const head = "eyebrow mb-5 text-brass-200";
  const link = "hover:text-logo-cream hover:underline underline-offset-4";
  const days = t.raw("days") as string[];
  const hoursRows = Object.entries(s.hours.week).sort(([a], [b]) => ((Number(a) + 6) % 7) - ((Number(b) + 6) % 7));

  return (
    <footer className="velvet-olive-deep on-dark relative mt-24 pb-28 md:pb-10">
      <div className="mx-auto max-w-[1320px] px-5 pt-20 sm:px-8 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Wordmark className="h-14 w-auto text-logo-cream" />
            <p className="mt-6 max-w-sm leading-relaxed text-logo-cream/80">{t("footer.about")}</p>
            <div className="mt-8 max-w-sm">
              <p className="font-display text-2xl !text-logo-cream">{t("lead.newsletterTitle")}</p>
              <p className="mb-4 mt-1 text-sm text-logo-cream/70">{t("lead.newsletterText")}</p>
              <NewsletterForm />
            </div>
          </div>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className={head}>{t("footer.shop")}</p>
              <ul className={col}>
                {(["hampers", "flowers", "cakes", "bundles", "chocolates", "occasions"] as const).map((k) => (
                  <li key={k}>
                    <Link className={link} href={`/${k}`}>
                      {t(`nav.${k}`)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link className={link} href="/custom-cake">
                    {t("nav.customCake")}
                  </Link>
                </li>
                <li>
                  <Link className={link} href="/build-a-bouquet">
                    {t("nav.buildBouquet")}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className={head}>{t("footer.corporate")}</p>
              <ul className={col}>
                <li><Link className={link} href="/corporate">{t("nav.corporate")}</Link></li>
                <li><Link className={link} href="/corporate/quote">{t("nav.requestQuote")}</Link></li>
                <li><Link className={link} href="/corporate#procurement">{t("nav.procurement")}</Link></li>
                <li><Link className={link} href="/custom-hamper">{t("nav.customHamper")}</Link></li>
                <li><Link className={link} href="/policies/sustainability">{t("nav.sustainability")}</Link></li>
              </ul>
            </div>
            <div>
              <p className={head}>{t("footer.help")}</p>
              <ul className={col}>
                <li><Link className={link} href="/contact">{t("nav.contact")}</Link></li>
                <li><Link className={link} href="/faq">{t("nav.faq")}</Link></li>
                
                {["delivery", "substitutions", "returns-refunds", "cancellations", "custom-orders", "allergens", "privacy", "terms", "payment-security"].map((p) => (
                  <li key={p}>
                    <Link className={link} href={`/policies/${p}`}>
                      {t(`policyNames.${p}` as never)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className={head}>{t("nav.contact")}</p>
              <ul className={col}>
                <li>
                  <a className={`${link} inline-flex items-center gap-2`} href={waLink(c.whatsapp, t("contact.waGeneral"))} target="_blank" rel="noopener">
                    <WhatsAppIcon size={18} /> WhatsApp
                  </a>
                </li>
                <li><a className={link} href={telLink(c.phone)} dir="ltr">{c.phone}</a></li>
                <li><a className={link} href={mailLink(c.email)}>{c.email}</a></li>
                <li><a className={link} href={mailLink(c.emailCorporate)}>{c.emailCorporate}</a></li>
                <li className="text-logo-cream/70">{locale === "ar" ? c.addressAr : c.address}</li>
                <li className="pt-2">
                  <p className="mb-1 text-xs uppercase tracking-[0.2em] text-brass-200">{t("contact.hours")}</p>
                  <ul className="text-xs text-logo-cream/70">
                    {hoursRows.map(([d, h]) => (
                      <li key={d} className="flex justify-between gap-4">
                        <span>{days[Number(d)]}</span>
                        <span dir="ltr">{h ? `${h[0]}–${h[1]}` : "—"}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <Ornament className="mx-auto mt-16 h-3 w-32 text-brass-300/70" />
        <div className="mt-8 flex flex-col items-center justify-between gap-5 text-xs text-logo-cream/60 md:flex-row">
          <p>
            © {new Date().getFullYear()} {s.business.legalName.replace(/\s*\[.*\]\s*/, "")}. {t("footer.rights")}
          </p>
          <div className="flex items-center gap-3" aria-label={t("footer.payments")}>
            {["VISA", "Mastercard", "AMEX", "Apple Pay", "Google Pay"].map((p) => (
              <span key={p} className="rounded border border-logo-cream/25 px-2 py-1 text-[0.65rem] tracking-wider text-logo-cream/75">
                {p}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <CookiePreferencesLink label={t("footer.cookie")} />
            <Link href="/" locale={locale === "ar" ? "en" : "ar"} className="underline-offset-4 hover:underline" lang={locale === "ar" ? "en" : "ar"}>
              {t("nav.language")}
            </Link>
          </div>
        </div>
        {s.features.demoMode && <p className="mt-6 text-center text-[0.7rem] text-brass-200/80">{t("footer.demo")}</p>}
      </div>
    </footer>
  );
}
