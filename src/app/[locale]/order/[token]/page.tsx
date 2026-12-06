import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { Link } from "@/i18n/navigation";
import { Banner } from "@/components/ui/Banner";
import { Container } from "@/components/ui/Section";
import { AskWhatsApp } from "@/components/site/Contact";

export const metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ locale: string; token: string }>; searchParams: Promise<{ receipt?: string }> }) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const receipt = Boolean((await searchParams).receipt);
  const o = await db.order.findUnique({
    where: { publicToken: token },
    include: { items: true, recipients: { include: { delivery: true } }, events: { where: { visibleToCustomer: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!o) notFound();
  const fmtDate = (d: Date) => new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-AE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d);

  return (
    <>
      <Banner title={t("order.thanks", { name: o.customerName.split(" ")[0] })} />
      <Container className="pt-10 text-center">
        <p className="eyebrow text-brass-600">{o.number}</p>
        <p className="mt-3">{o.status === "pending_payment" ? t("order.pending", { number: o.number }) : t("order.confirmed", { number: o.number })}</p>
        {o.status !== "pending_payment" && <p className="mt-1 text-sm text-muted">{t("order.emailSent", { email: o.email })}</p>}
      </Container>
      <Container className="grid gap-10 py-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-10">
          {o.status === "issue" && <p className="rounded-xl bg-olive-100 p-4 text-sm text-olive-900">{t("order.statuses.issue")}</p>}

          {o.recipients.map((r) => (
            <section key={r.id} className="rounded-xl border border-cream-300 bg-[#fffdf8] p-6">
              <p className="label">{t("order.deliverTo")}</p>
              <p className="font-display text-2xl text-olive-800">{r.name}</p>
              <p className="mt-1 text-sm text-muted">
                {r.building}, {r.area}, {t(`emirates.${r.emirate}` as never)}
              </p>
              <p className="mt-3 text-sm">
                {fmtDate(r.deliveryDate)} · <span dir="ltr">{r.slotLabel}</span>
              </p>
              {r.cardMessage && <p className="mt-3 rounded-xl bg-cream-100 p-3 font-display italic text-olive-800">“{r.cardMessage}”</p>}
                    </section>
          ))}
        </div>

        <aside className="h-fit rounded-xl border border-cream-300 bg-cream-100/60 p-6">
          <h2 className="font-display text-2xl">{t("order.items")}</h2>
          <ul className="mt-4 grid gap-3 text-sm">
            {o.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>
                  {i.name}
                  {i.variantName ? ` — ${i.variantName}` : ""} × {i.qty}
                </span>
                {!receipt && <span>{formatAED(i.unitFils * i.qty, locale)}</span>}
              </li>
            ))}
          </ul>
          {!receipt && (
            <dl className="mt-5 grid gap-2 border-t border-cream-300 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{t("checkout.deliveryFee")}</dt>
                <dd>{formatAED(o.deliveryFils, locale)}</dd>
              </div>
              <div className="flex justify-between text-base">
                <dt>{t("cart.total")}</dt>
                <dd className="font-medium">{formatAED(o.totalFils, locale)}</dd>
              </div>
              <p className="text-xs text-muted">{t("cart.vatIncl", { vat: formatAED(o.vatFils, locale) })}</p>
            </dl>
          )}
          <div className="mt-6 grid gap-3">
            <Link href={`/order/${token}?receipt=1`} className="text-sm text-olive-800 underline underline-offset-4">
              {t("order.receipt")}
            </Link>
            <AskWhatsApp className="btn btn-outline w-full text-olive-800" label="WhatsApp" />
            <Link href="/account" className="text-xs text-muted underline underline-offset-4">
              {t("order.createAccount")}
            </Link>
          </div>
        </aside>
      </Container>
    </>
  );
}
