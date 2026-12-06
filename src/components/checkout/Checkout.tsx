"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatAED } from "@/lib/money";
import { useCart } from "../cart/CartView";
import { EMIRATES, formatDeliveryDate } from "../product/DeliveryBlock";
import { AskWhatsApp } from "../site/Contact";
import { track } from "../site/SiteProvider";
import { CheckIcon, PlusIcon, ShieldIcon } from "../ui/Icons";

interface Recipient {
  key: string;
  name: string;
  phone: string;
  company: string;
  emirate: string;
  area: string;
  building: string;
  street: string;
  instructions: string;
  date: string;
  slotId: string;
  cardMessage: string;
  surprise: boolean;
  discreet: boolean;
}
interface Est {
  feeFils: number;
  freeOverFils: number | null;
  served: boolean;
  earliest: { date: string; slots: { id: string; label: string }[] } | null;
  slots?: { id: string; label: string }[];
}


function Field({ label, children, optional, opt }: { label: string; children: ReactNode; optional?: boolean; opt: string }) {
  return (
    <label className="block">
      <span className="label">
        {label} <span className="normal-case tracking-normal">{optional ? `(${opt})` : "*"}</span>
      </span>
      {children}
    </label>
  );
}

function Step({ n, title, done, summary, children, cur, setCur, editLabel }: { n: number; title: string; done: boolean; summary: ReactNode; children: ReactNode; cur: number; setCur: (n: number) => void; editLabel: string }) {
  return (
    <section className="rounded-xl border border-cream-300 bg-[#fffdf8]" aria-labelledby={`step-${n}`}>
      <header className="flex items-center justify-between gap-4 p-5 sm:p-6">
        <h2 id={`step-${n}`} className="flex items-center gap-3 font-display text-2xl">
          <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm ${done && cur !== n ? "bg-olive-700 text-logo-cream" : "border border-brass-500 text-olive-800"}`}>
            {done && cur !== n ? <CheckIcon size={16} /> : n}
          </span>
          {title}
        </h2>
        {cur !== n && done && (
          <button className="text-xs uppercase tracking-[0.16em] text-olive-800 underline underline-offset-4" onClick={() => setCur(n)}>
            {editLabel}
          </button>
        )}
      </header>
      {cur === n ? <div className="border-t border-cream-200 p-5 sm:p-6">{children}</div> : done && <div className="-mt-2 px-5 pb-5 text-sm text-muted sm:px-6">{summary}</div>}
    </section>
  );
}

const blank = (key: string): Recipient => ({ key, name: "", phone: "", company: "", emirate: "dubai", area: "", building: "", street: "", instructions: "", date: "", slotId: "", cardMessage: "", surprise: false, discreet: false });

export function Checkout({ methods, vatRate }: { methods: { stripe: boolean; demo: boolean }; vatRate: number }) {
  const t = useTranslations("checkout");
  const tc = useTranslations("cart");
  const td = useTranslations("deliveryBlock");
  const te = useTranslations("emirates");
  const locale = useLocale();
  const { cart } = useCart();
  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", company: "" });
  const [recipients, setRecipients] = useState<Recipient[]>([blank("r1")]);
  const [assign, setAssign] = useState<Record<string, string>>({});
  const [billing, setBilling] = useState({ needInvoice: false, company: "", trn: "", po: "" });
  const [payment, setPayment] = useState<"stripe" | "demo">(methods.stripe ? "stripe" : "demo");
  const [consent, setConsent] = useState({ whatsapp: false, marketing: false });
  const [ests, setEsts] = useState<Record<string, Est>>({});
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [meRecipient, setMeRecipient] = useState(false);

  const itemsFor = (key: string) => (cart?.items ?? []).filter((i) => (assign[i.id] ?? recipients[0].key) === key);

  // Delivery estimates & slots per recipient
  const depKey = recipients.map((r) => `${r.key}:${r.emirate}:${r.date}:${itemsFor(r.key).map((i) => i.productId).join(".")}`).join("|");
  useEffect(() => {
    if (!cart) return;
    recipients.forEach((r) => {
      const ids = itemsFor(r.key).map((i) => i.productId);
      if (!ids.length) return;
      fetch("/api/delivery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ emirate: r.emirate, productIds: ids, date: r.date || undefined }) })
        .then((res) => res.json())
        .then((d: Est) => {
          setEsts((e) => ({ ...e, [r.key]: d }));
          // default date to earliest; drop slot if not available
          setRecipients((rs) =>
            rs.map((x) => {
              if (x.key !== r.key) return x;
              const date = x.date && d.earliest && x.date >= d.earliest.date ? x.date : d.earliest?.date ?? "";
              const slots = (date === x.date ? d.slots : d.earliest?.slots) ?? d.earliest?.slots ?? [];
              const slotId = slots.some((s) => s.id === x.slotId) ? x.slotId : slots[0]?.id ?? "";
              return date === x.date && slotId === x.slotId ? x : { ...x, date, slotId };
            }),
          );
        });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depKey, cart]);

  const totals = useMemo(() => {
    const sub = cart?.subtotalFils ?? 0;
    const del = recipients.reduce((s, r) => {
      const e = ests[r.key];
      const items = itemsFor(r.key);
      if (!e || !items.length) return s;
      const rs = items.reduce((a, i) => a + i.lineFils, 0);
      return s + (e.freeOverFils && rs >= e.freeOverFils ? 0 : e.feeFils);
    }, 0);
    const total = sub + del;
    return { sub, del, total, vat: Math.round((total * vatRate) / (1 + vatRate)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, recipients, ests, assign, vatRate]);

  if (!cart) return <p className="py-20 text-center text-muted">…</p>;
  if (!cart.items.length)
    return (
      <div className="py-20 text-center">
        <p className="font-display text-3xl">{t("errors.empty")}</p>
        <Link href="/hampers" className="btn btn-primary mt-6">
          {tc("emptyCta")}
        </Link>
      </div>
    );

  const upd = (key: string, patch: Partial<Recipient>) => setRecipients((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const validDetails = customer.name.trim().length > 1 && /\S+@\S+\.\S+/.test(customer.email) && customer.phone.trim().length > 6;
  const validRecipients = recipients.every((r) => !itemsFor(r.key).length || (r.name && r.phone && r.area && r.building && r.date && r.slotId && ests[r.key]?.served !== false));

  const place = async () => {
    setPlacing(true);
    setError(null);
    track("checkout_submit", { valueFils: totals.total, recipients: recipients.length });
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locale,
        customer: { ...customer, company: customer.company || undefined },
        recipients: recipients.filter((r) => itemsFor(r.key).length).map((r) => ({ ...r, company: r.company || undefined, street: r.street || undefined, instructions: r.instructions || undefined, cardMessage: r.cardMessage || undefined })),
        assignments: assign,
        billing,
        payment,
        consentWhatsapp: consent.whatsapp,
        consentMarketing: consent.marketing,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.redirectUrl) {
      window.location.href = d.redirectUrl;
      return;
    }
    setPlacing(false);
    const code = d.error as string;
    setError(["date_unavailable", "slot_unavailable", "emirate_not_served", "empty"].includes(code) ? t(`errors.${code}` as never) : t("errors.generic"));
    if (["date_unavailable", "slot_unavailable", "emirate_not_served"].includes(code)) setStep(2);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
      <div className="grid content-start gap-5">
        <p className="text-sm text-muted">{t("guestNote")}</p>

        <Step cur={step} setCur={setStep} editLabel={t("edit")} n={1} title={t("step1")} done={validDetails} summary={`${customer.name} · ${customer.email} · ${customer.phone}`}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field opt={t("optional")} label={t("name")}>
              <input className="field" autoComplete="name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} required />
            </Field>
            <Field opt={t("optional")} label={t("email")}>
              <input className="field" type="email" autoComplete="email" dir="ltr" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} required />
            </Field>
            <Field opt={t("optional")} label={t("phone")}>
              <input className="field" type="tel" autoComplete="tel" dir="ltr" placeholder="+971" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} required />
            </Field>
            <Field opt={t("optional")} label={t("company")} optional>
              <input className="field" autoComplete="organization" value={customer.company} onChange={(e) => setCustomer({ ...customer, company: e.target.value })} />
            </Field>
          </div>
          <button className="btn btn-primary mt-6" disabled={!validDetails} onClick={() => setStep(2)}>
            {t("continue")}
          </button>
        </Step>

        <Step
          cur={step}
          setCur={setStep}
          editLabel={t("edit")}
          n={2}
          title={t("step2")}
          done={validDetails && validRecipients && step > 2}
          summary={recipients
            .filter((r) => itemsFor(r.key).length)
            .map((r) => `${r.name} · ${r.area}, ${te(r.emirate as never)} · ${r.date ? formatDeliveryDate(r.date, locale, td) : ""}`)
            .join(" | ")}
        >
          <div className="grid gap-8">
            {recipients.map((r, idx) => {
              const e = ests[r.key];
              const slots = (r.date && r.date !== e?.earliest?.date ? e?.slots : e?.earliest?.slots) ?? e?.slots ?? [];
              return (
                <fieldset key={r.key} className="grid gap-4">
                  <legend className="mb-2 flex w-full items-center justify-between font-display text-xl text-olive-800">
                    <span>
                      {recipients.length > 1 ? `${idx + 1}. ` : ""}
                      {t("recipientName")}
                    </span>
                    {idx > 0 && (
                      <button className="text-xs uppercase tracking-[0.14em] text-muted underline" onClick={() => setRecipients((rs) => rs.filter((x) => x.key !== r.key))}>
                        {tc("remove")}
                      </button>
                    )}
                  </legend>
                  {idx === 0 && (
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="accent-olive-700"
                        checked={meRecipient}
                        onChange={(ev) => {
                          setMeRecipient(ev.target.checked);
                          if (ev.target.checked) upd(r.key, { name: customer.name, phone: customer.phone });
                        }}
                      />
                      {t("sameAsMe")}
                    </label>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field opt={t("optional")} label={t("recipientName")}>
                      <input className="field" value={r.name} onChange={(ev) => upd(r.key, { name: ev.target.value })} />
                    </Field>
                    <Field opt={t("optional")} label={t("recipientPhone")}>
                      <input className="field" type="tel" dir="ltr" placeholder="+971" value={r.phone} onChange={(ev) => upd(r.key, { phone: ev.target.value })} />
                    </Field>
                    <Field opt={t("optional")} label={t("emirate")}>
                      <select className="field" value={r.emirate} onChange={(ev) => upd(r.key, { emirate: ev.target.value, date: "", slotId: "" })}>
                        {EMIRATES.map((em) => (
                          <option key={em} value={em}>
                            {te(em)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field opt={t("optional")} label={t("area")}>
                      <input className="field" autoComplete="address-level3" value={r.area} onChange={(ev) => upd(r.key, { area: ev.target.value })} />
                    </Field>
                    <Field opt={t("optional")} label={t("building")}>
                      <input className="field" autoComplete="address-line2" value={r.building} onChange={(ev) => upd(r.key, { building: ev.target.value })} />
                    </Field>
                    <Field opt={t("optional")} label={t("street")} optional>
                      <input className="field" autoComplete="address-line1" value={r.street} onChange={(ev) => upd(r.key, { street: ev.target.value })} />
                    </Field>
                    <Field opt={t("optional")} label={t("date")}>
                      <input
                        className="field"
                        type="date"
                        min={e?.earliest?.date}
                        value={r.date}
                        onChange={(ev) => upd(r.key, { date: ev.target.value, slotId: "" })}
                      />
                    </Field>
                    <Field opt={t("optional")} label={t("slot")}>
                      <select className="field" value={r.slotId} onChange={(ev) => upd(r.key, { slotId: ev.target.value })} disabled={!slots.length}>
                        {!slots.length && <option value="">—</option>}
                        {slots.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  {e && !e.served && <p className="text-sm text-[#9b2c2c]">{t("errors.emirate_not_served")}</p>}
                  {e?.earliest && <p className="text-xs text-olive-800">{`${td("earliest")}: ${formatDeliveryDate(e.earliest.date, locale, td)} · ${td("fee", { fee: formatAED(e.feeFils, locale) })}`}</p>}
                  <Field opt={t("optional")} label={t("instructions")} optional>
                    <textarea className="field" rows={2} value={r.instructions} onChange={(ev) => upd(r.key, { instructions: ev.target.value })} />
                  </Field>
                  <Field opt={t("optional")} label={t("giftMessage")} optional>
                    <textarea className="field" rows={3} maxLength={250} value={r.cardMessage} onChange={(ev) => upd(r.key, { cardMessage: ev.target.value })} />
                  </Field>
                  <div className="grid gap-2 text-sm">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="accent-olive-700" checked={r.surprise} onChange={(ev) => upd(r.key, { surprise: ev.target.checked })} /> {t("surprise")}
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="accent-olive-700" checked={r.discreet} onChange={(ev) => upd(r.key, { discreet: ev.target.checked })} /> {t("discreet")}
                    </label>
                  </div>
                </fieldset>
              );
            })}

            {recipients.length > 1 && (
              <div className="rounded-xl bg-cream-100 p-4">
                <p className="label">{tc("title")}</p>
                <ul className="grid gap-2">
                  {cart.items.map((i) => (
                    <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span>
                        {i.name} × {i.qty}
                      </span>
                      <select className="field !min-h-9 !w-auto !py-1 !text-sm" value={assign[i.id] ?? recipients[0].key} onChange={(ev) => setAssign({ ...assign, [i.id]: ev.target.value })}>
                        {recipients.map((r, k) => (
                          <option key={r.key} value={r.key}>
                            {k + 1}. {r.name || t("recipientName")}
                          </option>
                        ))}
                      </select>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <button className="inline-flex items-center gap-2 self-start text-sm text-olive-800" onClick={() => setRecipients((rs) => [...rs, blank(`r${rs.length + 1}${Date.now() % 1000}`)])}>
              <PlusIcon size={16} /> {locale === "ar" ? "أضف مستلمًا آخر" : "Send to another recipient"}
            </button>
          </div>
          <button className="btn btn-primary mt-6" disabled={!validRecipients} onClick={() => setStep(3)}>
            {t("continue")}
          </button>
        </Step>

        <Step cur={step} setCur={setStep} editLabel={t("edit")} n={3} title={t("step4")} done={step > 3} summary={billing.needInvoice ? `${billing.company} ${billing.trn}` : billing.po || "—"}>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-olive-700" checked={billing.needInvoice} onChange={(e) => setBilling({ ...billing, needInvoice: e.target.checked })} /> {t("needInvoice")}
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {billing.needInvoice && (
              <>
                <Field opt={t("optional")} label={t("billingCompany")}>
                  <input className="field" value={billing.company} onChange={(e) => setBilling({ ...billing, company: e.target.value })} />
                </Field>
                <Field opt={t("optional")} label={t("trn")} optional>
                  <input className="field" dir="ltr" value={billing.trn} onChange={(e) => setBilling({ ...billing, trn: e.target.value })} />
                </Field>
              </>
            )}
            <Field opt={t("optional")} label={t("po")} optional>
              <input className="field" dir="ltr" value={billing.po} onChange={(e) => setBilling({ ...billing, po: e.target.value })} />
            </Field>
          </div>
          <button className="btn btn-primary mt-6" onClick={() => setStep(4)}>
            {t("continue")}
          </button>
        </Step>

        <Step cur={step} setCur={setStep} editLabel={t("edit")} n={4} title={t("step5")} done={false} summary="">
          <fieldset className="grid gap-3">
            <legend className="label">{t("payment")}</legend>
            {methods.stripe && (
              <label className={`flex items-center gap-3 rounded-xl border p-4 ${payment === "stripe" ? "border-olive-800" : "border-cream-300"}`}>
                <input type="radio" name="pay" className="accent-olive-800" checked={payment === "stripe"} onChange={() => setPayment("stripe")} /> {t("payCard")}
              </label>
            )}
            {methods.demo && (
              <label className={`flex items-center gap-3 rounded-xl border p-4 ${payment === "demo" ? "border-olive-800" : "border-cream-300"}`}>
                <input type="radio" name="pay" className="accent-olive-800" checked={payment === "demo"} onChange={() => setPayment("demo")} /> {t("payDemo")}
              </label>
            )}
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-cream-300 p-4 text-sm text-muted">
              <input type="radio" disabled /> {t("payBank")}
            </div>
          </fieldset>
          <div className="mt-5 grid gap-2 text-sm">
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1 accent-olive-700" checked={consent.whatsapp} onChange={(e) => setConsent({ ...consent, whatsapp: e.target.checked })} /> {t("consentWhatsapp")}
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1 accent-olive-700" checked={consent.marketing} onChange={(e) => setConsent({ ...consent, marketing: e.target.checked })} /> {t("consentMarketing")}
            </label>
          </div>
          <p className="mt-5 text-xs text-muted">
            {t("terms")}{" "}
            <Link href="/policies/terms" className="underline">
              ↗
            </Link>
          </p>
          {error && (
            <p className="mt-4 rounded-xl bg-olive-100 p-3 text-sm text-olive-900" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-primary mt-5 w-full !text-[0.85rem]" disabled={placing || !validDetails || !validRecipients} onClick={place}>
            {placing ? t("placing") : t("placeOrder", { total: formatAED(totals.total, locale) })}
          </button>
          <p className="mt-3 flex items-center gap-2 text-xs text-muted">
            <ShieldIcon size={16} className="text-olive-700" /> {t("secure")}
          </p>
        </Step>
      </div>

      <aside className="h-fit rounded-xl border border-cream-300 bg-cream-100/60 p-6 lg:sticky lg:top-[calc(var(--header-h)+24px)]">
        <h2 className="font-display text-2xl">{t("summary")}</h2>
        <ul className="mt-5 grid gap-4">
          {cart.items.map((i) => (
            <li key={i.id} className="flex gap-3 text-sm">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-cream-200">{i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}</div>
              <div className="flex-1">
                <p className="font-display text-lg leading-tight text-olive-800">{i.name}</p>
                <p className="text-muted">
                  {i.variantName ? `${i.variantName} · ` : ""}× {i.qty}
                </p>
              </div>
              <p>{formatAED(i.lineFils, locale)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-6 grid gap-2 border-t border-cream-300 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{tc("subtotal")}</dt>
            <dd>{formatAED(totals.sub, locale)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{t("deliveryFee")}</dt>
            <dd>{totals.del === 0 ? td("free") : formatAED(totals.del, locale)}</dd>
          </div>
          <div className="flex justify-between text-base">
            <dt>{tc("total")}</dt>
            <dd className="font-medium">{formatAED(totals.total, locale)}</dd>
          </div>
          <p className="text-xs text-muted">{tc("vatIncl", { vat: formatAED(totals.vat, locale) })}</p>
        </dl>
        <div className="mt-6 border-t border-cream-300 pt-5">
          <p className="mb-3 text-sm text-muted">{t("help")}</p>
          <AskWhatsApp className="btn btn-outline w-full text-olive-800" label="WhatsApp" />
        </div>
      </aside>
    </div>
  );
}
