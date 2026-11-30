import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/ui/Section";
import { Ornament } from "@/components/brand/Wordmark";
import { AskWhatsApp } from "@/components/site/Contact";
import { CheckIcon } from "@/components/ui/Icons";

export const metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

const FLOW = ["received", "in_production", "packed", "dispatched", "delivered"] as const;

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
  const idx = FLOW.indexOf(o.status as (typeof FLOW)[number]);
  const fmtDate = (d: Date) => new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-AE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d);

  return (
    <>
      <section className="velvet-olive on-dark">
        <Container className="py-16 text-center sm:py-20">
          <p className="eyebrow text-brass-200">{o.number}</p>
          <h1 className="mt-4 text-4xl !text-logo-cream sm:text-5xl">{t("order.thanks", { name: o.customerName.split(" ")[0] })}</h1>
          <Ornament className="mx-auto mt-5 h-3 w-28 text-brass-300" />
          <p className="mt-5 text-logo-cream/85">{o.status === "pending_payment" ? t("order.pending", { number: o.number }) : t("order.confirmed", { number: o.number })}</p>
          {o.status !== "pending_payment" && <p className="mt-2 text-sm text-logo-cream/70">{t("order.emailSent", { email: o.email })}</p>}
        </Container>
      </section>
      <Container className="grid gap-10 py-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-10">
          <section aria-label={t("order.status")}>
            <h2 className="mb-6 font-display text-3xl">{t("order.track")}</h2>
            <ol className="grid gap-0">
              {FLOW.map((s, k) => (
                <li key={s} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full border ${k <= idx ? "border-olive-700 bg-olive-700 text-logo-cream" : "border-cream-300 text-muted"}`}>{k <= idx ? <CheckIcon size={15} /> : k + 1}</span>
                    {k < FLOW.length - 1 && <span className={`h-8 w-px ${k < idx ? "bg-olive-700" : "bg-cream-300"}`} />}
                  </div>
                  <p className={`pt-1 ${k <= idx ? "text-ink" : "text-muted"}`}>{t(`order.statuses.${s}`)}</p>
                </li>
              ))}
            </ol>
            {o.status === "issue" && <p className="mt-4 rounded-xl bg-plum-100 p-4 text-sm text-plum-800">{t("order.statuses.issue")}</p>}
          </section>

          {o.recipients.map((r) => (
            <section key={r.id} className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
              <p className="label">{t("order.deliverTo")}</p>
              <p className="font-display text-2xl text-plum-700">{r.name}</p>
              <p className="mt-1 text-sm text-muted">
                {r.building}, {r.area}, {t(`emirates.${r.emirate}` as never)}
              </p>
              <p className="mt-3 text-sm">
                {fmtDate(r.deliveryDate)} · <span dir="ltr">{r.slotLabel}</span>
              </p>
              {r.cardMessage && <p className="mt-3 rounded-xl bg-cream-100 p-3 font-display italic text-plum-700">“{r.cardMessage}”</p>}
              {r.delivery?.proofPhotoUrl && <p className="mt-3 text-sm text-olive-800">Delivered · proof on file</p>}
            </section>
          ))}
        </div>

        <aside className="h-fit rounded-[22px] border border-cream-300 bg-cream-100/60 p-6">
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
            <Link href={`/order/${token}?receipt=1`} className="text-sm text-plum-700 underline underline-offset-4">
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
