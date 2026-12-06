import QRCode from "qrcode";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSettings } from "@/lib/settings";
import { mailLink, telLink, waLink } from "@/lib/contact";
import { Banner } from "@/components/ui/Banner";
import { Container } from "@/components/ui/Section";
import { CallbackForm, ContactForm } from "@/components/forms/LeadForms";
import { OnlineIndicator } from "@/components/site/Contact";
import { BuildingIcon, GiftIcon, MailIcon, PhoneIcon, WhatsAppIcon } from "@/components/ui/Icons";

export const metadata = { title: "Contact" };

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const s = await getSettings();
  const c = s.contact;
  const qr = await QRCode.toDataURL(waLink(c.whatsapp, t("contact.waGeneral")), { margin: 1, width: 220, color: { dark: "#556340", light: "#FFFDF8" } });
  const days = t.raw("days") as string[];

  const desks = [
    { icon: BuildingIcon, title: t("contact.corporateDesk"), wa: c.whatsappCorporate, phone: c.phoneCorporate, email: c.emailCorporate, msg: t("contact.waCorporate") },
    { icon: GiftIcon, title: t("contact.personalDesk"), wa: c.whatsapp, phone: c.phone, email: c.email, msg: t("contact.waGeneral") },
  ];

  return (
    <>
      <Banner title={t("contactPage.title")} />
      <Container className="pt-10 text-center">
        <p className="mx-auto max-w-lg text-muted">{t("contactPage.lead")}</p>
        <OnlineIndicator className="mt-4 justify-center text-sm text-muted" />
      </Container>
      <Container className="grid gap-6 py-14 md:grid-cols-2">
        {desks.map((d) => (
          <div key={d.title} className="rounded-xl border border-cream-300 bg-[#fffdf8] p-7">
            <d.icon className="text-brass-600" size={26} />
            <h2 className="mt-4 text-3xl">{d.title}</h2>
            <ul className="mt-5 grid gap-3">
              <li>
                <a href={waLink(d.wa, d.msg)} target="_blank" rel="noopener" className="inline-flex items-center gap-3 hover:text-olive-800">
                  <WhatsAppIcon className="text-olive-700" /> WhatsApp
                </a>
              </li>
              <li>
                <a href={telLink(d.phone)} className="inline-flex items-center gap-3 hover:text-olive-800" dir="ltr">
                  <PhoneIcon className="text-olive-700" /> {d.phone}
                </a>
              </li>
              <li>
                <a href={mailLink(d.email)} className="inline-flex items-center gap-3 hover:text-olive-800">
                  <MailIcon className="text-olive-700" /> {d.email}
                </a>
              </li>
            </ul>
          </div>
        ))}
      </Container>
      <Container className="grid gap-12 pb-20 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-14">
          <section>
            <h2 className="mb-6 text-3xl">{t("contactPage.formTitle")}</h2>
            <ContactForm />
          </section>
          <section className="rounded-xl bg-cream-100 p-7">
            <CallbackForm />
          </section>
        </div>
        <aside className="grid content-start gap-8">
          <div className="rounded-xl border border-cream-300 bg-[#fffdf8] p-7 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={t("contactPage.scan")} width={180} height={180} className="mx-auto" />
            <p className="mt-3 text-sm text-muted">{t("contactPage.scan")}</p>
          </div>
          <div>
            <p className="label">{t("contactPage.serviceArea")}</p>
            <p className="font-display text-2xl text-olive-800">{c.serviceArea}</p>
            <p className="mt-2 text-sm text-muted">{locale === "ar" ? c.addressAr : c.address}</p>
            <div className="mt-5 overflow-hidden rounded-xl border border-cream-300">
              <iframe
                title="Service area map"
                className="h-64 w-full grayscale-[0.4]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src="https://www.openstreetmap.org/export/embed.html?bbox=54.2%2C24.2%2C55.7%2C25.5&layer=mapnik"
              />
            </div>
          </div>
          <div>
            <p className="label">{t("contact.hours")}</p>
            <ul className="text-sm">
              {Object.entries(s.hours.week).map(([d, h]) => (
                <li key={d} className="flex justify-between border-b border-cream-200 py-1.5">
                  <span>{days[Number(d)]}</span>
                  <span dir="ltr">{h ? `${h[0]} – ${h[1]}` : "—"}</span>
                </li>
              ))}
            </ul>
          </div>
          {c.isPlaceholder && <p className="text-xs text-muted">{t("contact.placeholderNote")}</p>}
        </aside>
      </Container>
    </>
  );
}
