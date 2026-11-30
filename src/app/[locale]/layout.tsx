import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { fontVars } from "@/lib/fonts";
import { getSettings } from "@/lib/settings";
import { getNavTaxonomy, pick } from "@/lib/catalog";
import { siteUrl } from "@/lib/contact";
import { SiteProvider } from "@/components/site/SiteProvider";
import { Header, type NavData } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { QuickContact } from "@/components/site/Contact";
import { ConsentBanner } from "@/components/site/Consent";
import "../globals.css";

export const viewport: Viewport = { themeColor: "#556340", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const base = siteUrl();
  return {
    metadataBase: new URL(base),
    title: { default: t("title"), template: `%s · ${t("brand")}` },
    description: t("description"),
    applicationName: "Monarch",
    alternates: { canonical: locale === "en" ? "/" : "/ar", languages: { en: "/", ar: "/ar", "x-default": "/" } },
    openGraph: { type: "website", siteName: "Monarch — Luxury Boutique", locale: locale === "ar" ? "ar_AE" : "en_AE", images: [{ url: "/brand/og-default.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
    icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/brand/favicon-32.png", sizes: "32x32" }], apple: "/apple-icon.png" },
  };
}

// Pages read live catalogue/settings data; render per request (no DB needed at build time).
export const dynamic = "force-dynamic";

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [settings, tax] = await Promise.all([getSettings(), getNavTaxonomy()]);
  const nav: NavData = {
    cats: tax.cats.map((c) => ({ slug: c.slug, name: pick(c, "name", locale), children: c.children.map((ch) => ({ slug: ch.slug, name: pick(ch, "name", locale), isEnquiry: ch.isEnquiry })) })),
    collections: tax.collections.map((c) => ({ slug: c.slug, name: pick(c, "name", locale) })),
    occasions: tax.occasions.map((o) => ({ slug: o.slug, name: pick(o, "name", locale), corporate: o.corporate })),
  };

  const orgLd = {
    "@context": "https://schema.org",
    "@type": ["Organization", "LocalBusiness"],
    name: "Monarch — Luxury Boutique",
    url: siteUrl(),
    logo: `${siteUrl()}/brand/monarch-logo-olive.png`,
    image: `${siteUrl()}/brand/og-default.png`,
    areaServed: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"].map((n) => ({ "@type": "City", name: n })),
    address: { "@type": "PostalAddress", addressCountry: "AE", addressLocality: "Dubai" },
    ...(settings.contact.isPlaceholder ? {} : { telephone: settings.contact.phone, email: settings.contact.email }),
  };

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={fontVars}>
      <body className="min-h-screen">
        <NextIntlClientProvider>
          <SiteProvider
            config={{ contact: settings.contact, hours: settings.hours, conciergeName: settings.features.conciergeName, demoMode: settings.features.demoMode, siteUrl: siteUrl() }}
          >
            <Header nav={nav} />
            <main id="main">{children}</main>
            <Footer />
            <QuickContact />
            <ConsentBanner gaId={process.env.NEXT_PUBLIC_GA4_ID} />
          </SiteProvider>
        </NextIntlClientProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
      </body>
    </html>
  );
}
