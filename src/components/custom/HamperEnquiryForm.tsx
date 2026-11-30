"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { estimateHamper } from "@/lib/pricing";
import { formatAED } from "@/lib/money";
import { AskWhatsApp } from "../site/Contact";
import { track } from "../site/SiteProvider";
import { CheckIcon, PlusIcon } from "../ui/Icons";

const STYLES = ["Keepsake box", "Wicker basket", "Acrylic box", "Wooden crate", "Tray arrangement"];
const CONTENTS = ["Gourmet", "Sweets & chocolate", "Coffee & tea", "Wellness", "Flowers", "Cake", "Candles", "Dates", "Stationery", "Non-alcoholic sparkling"];
const DIETARY = ["Halal", "Vegetarian", "Alcohol-free", "Nut-free"];
const BRANDING = ["Logo ribbon", "Branded card", "Sleeve", "Custom box", "Sticker"];
const CITIES = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"];

export function HamperEnquiryForm() {
  const locale = useLocale();
  const ar = locale === "ar";
  const [f, setF] = useState({
    customerType: "company" as "personal" | "company",
    customerName: "",
    email: "",
    phone: "",
    companyName: "",
    occasion: "Client appreciation",
    recipientType: "Clients",
    quantity: 10,
    budgetPerHamper: 300,
    deliveryDate: "",
    cities: ["Dubai"] as string[],
    baseStyle: STYLES[0],
    contents: [] as string[],
    dietary: [] as string[],
    theme: "",
    branding: [] as string[],
    message: "",
    brief: "",
    images: [] as { key: string; url: string }[],
    consent: false,
  });
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  const [done, setDone] = useState<{ reference: string; cardUrl: string; quoteReference: string | null } | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k: "cities" | "contents" | "dietary" | "branding", v: string) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const est = useMemo(() => estimateHamper(f.budgetPerHamper * 100, f.quantity, f.branding.length), [f.budgetPerHamper, f.quantity, f.branding.length]);
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm transition ${on ? "border-plum-700 bg-plum-700 text-logo-cream" : "border-cream-300 bg-[#fffdf8] hover:border-brass-500"}`;

  const upload = async (files: FileList | null) => {
    for (const file of Array.from(files ?? []).slice(0, 6 - f.images.length)) {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/uploads", { method: "POST", body: fd });
      if (r.ok) {
        const d = await r.json();
        setF((x) => ({ ...x, images: [...x.images, d] }));
      }
    }
  };

  const submit = async () => {
    setState("sending");
    const res = await fetch("/api/hamper-enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, locale, companyName: f.companyName || undefined }),
    });
    if (res.ok) {
      const d = await res.json();
      setDone(d);
      track("hamper_enquiry_submitted", { quantity: f.quantity });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else setState("error");
  };

  if (done)
    return (
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <p className="flex items-center gap-3 font-display text-4xl text-plum-700">
            <CheckIcon /> {done.reference}
          </p>
          <p className="mt-4 leading-relaxed text-muted">
            {ar ? "وصل طلبك إلى فريق الهدايا، وسنردّ قريبًا بمقترح مخصّص." : "Your enquiry is with our gifting team. We'll reply shortly with a curated proposal and confirmed pricing."}
            {done.quoteReference && (ar ? ` تم فتح عرض سعر للشركات: ${done.quoteReference}.` : ` A corporate quote has been opened: ${done.quoteReference}.`)}
          </p>
          <div className="mt-6">
            <AskWhatsApp label={ar ? "تابع على واتساب" : "Continue on WhatsApp"} className="btn btn-primary" />
          </div>
        </div>
        <Image src={done.cardUrl} alt="Hamper enquiry card" width={1080} height={1500} className="h-auto w-full rounded-2xl border border-cream-300" />
      </div>
    );

  return (
    <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
      <div className="grid gap-8">
        <div className="flex gap-2">
          {(["company", "personal"] as const).map((c) => (
            <button key={c} className={chip(f.customerType === c)} onClick={() => set("customerType", c)}>
              {c === "company" ? (ar ? "لشركة" : "For a company") : ar ? "شخصي" : "Personal"}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">{ar ? "المناسبة" : "Occasion"}</span>
            <input className="field" value={f.occasion} onChange={(e) => set("occasion", e.target.value)} />
          </label>
          <label>
            <span className="label">{ar ? "المستلمون" : "Recipients"}</span>
            <input className="field" value={f.recipientType} onChange={(e) => set("recipientType", e.target.value)} />
          </label>
          <label>
            <span className="label">{ar ? "الكمية" : "Quantity"}</span>
            <input className="field" type="number" min={1} value={f.quantity} onChange={(e) => set("quantity", Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <label>
            <span className="label">{ar ? "الميزانية لكل سلة (درهم)" : "Budget per hamper (AED)"}</span>
            <input className="field" type="number" min={50} step={25} value={f.budgetPerHamper} onChange={(e) => set("budgetPerHamper", Math.max(50, Number(e.target.value) || 50))} />
          </label>
          <label>
            <span className="label">{ar ? "تاريخ التوصيل" : "Delivery date"}</span>
            <input className="field" type="date" value={f.deliveryDate} onChange={(e) => set("deliveryDate", e.target.value)} />
          </label>
          <div>
            <span className="label">{ar ? "المدن" : "Cities"}</span>
            <div className="flex flex-wrap gap-2">
              {CITIES.map((c) => (
                <button key={c} className={chip(f.cities.includes(c))} onClick={() => toggle("cities", c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
        {[
          { k: "baseStyle", label: ar ? "أسلوب السلة" : "Base style", opts: STYLES, single: true },
          { k: "contents", label: ar ? "المحتويات المفضّلة" : "Preferred contents", opts: CONTENTS },
          { k: "dietary", label: ar ? "احتياجات غذائية" : "Dietary needs", opts: DIETARY },
          { k: "branding", label: ar ? "الهوية" : "Branding", opts: BRANDING },
        ].map((g) => (
          <div key={g.k}>
            <span className="label">{g.label}</span>
            <div className="flex flex-wrap gap-2">
              {g.opts.map((o) => {
                const on = g.single ? f.baseStyle === o : (f[g.k as "contents"] as string[]).includes(o);
                return (
                  <button key={o} className={chip(on)} onClick={() => (g.single ? set("baseStyle", o) : toggle(g.k as "contents", o))} aria-pressed={on}>
                    {o}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">{ar ? "الألوان / الثيم" : "Colour theme"}</span>
            <input className="field" value={f.theme} onChange={(e) => set("theme", e.target.value)} placeholder="e.g. Brand navy & gold" />
          </label>
          <label>
            <span className="label">{ar ? "رسالة البطاقة" : "Card message"}</span>
            <input className="field" value={f.message} onChange={(e) => set("message", e.target.value)} />
          </label>
        </div>
        <label>
          <span className="label">{ar ? "الموجز" : "Your brief"}</span>
          <textarea className="field" rows={4} value={f.brief} onChange={(e) => set("brief", e.target.value)} />
        </label>
        <div>
          <span className="label">{ar ? "صور ملهمة / الشعار" : "Inspiration images / logo"}</span>
          <div className="flex flex-wrap gap-3">
            {f.images.map((im) => (
              <div key={im.key} className="relative h-20 w-20 overflow-hidden rounded-xl">
                <Image src={im.url} alt="" fill sizes="80px" className="object-cover" />
              </div>
            ))}
            <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-xl border border-dashed border-brass-500">
              <PlusIcon />
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
            </label>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">{ar ? "الاسم" : "Your name"}</span>
            <input className="field" value={f.customerName} onChange={(e) => set("customerName", e.target.value)} />
          </label>
          {f.customerType === "company" && (
            <label>
              <span className="label">{ar ? "الشركة" : "Company"}</span>
              <input className="field" value={f.companyName} onChange={(e) => set("companyName", e.target.value)} />
            </label>
          )}
          <label>
            <span className="label">Email</span>
            <input className="field" type="email" dir="ltr" value={f.email} onChange={(e) => set("email", e.target.value)} />
          </label>
          <label>
            <span className="label">{ar ? "الجوال" : "Mobile"}</span>
            <input className="field" type="tel" dir="ltr" placeholder="+971" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
          </label>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 accent-olive-700" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} />
          {ar ? "أوافق على مشاركة طلبي مع فريق الهدايا عبر واتساب والبريد." : "I agree my enquiry and images are shared with Monarch's gifting team via WhatsApp and email."}
        </label>
        {state === "error" && <p className="text-sm text-[#9b2c2c]">{ar ? "يرجى مراجعة البيانات." : "Please check your details and try again."}</p>}
        <button className="btn btn-plum self-start" disabled={!f.consent || !f.customerName || !f.email || f.phone.length < 7 || state === "sending"} onClick={submit}>
          {state === "sending" ? "…" : ar ? "أرسل الطلب" : "Send hamper enquiry"}
        </button>
      </div>
      <aside className="h-fit rounded-[22px] bg-cream-100 p-6 lg:sticky lg:top-[calc(var(--header-h)+24px)]">
        <p className="eyebrow text-brass-600">{ar ? "تقدير مبدئي" : "Indicative estimate"}</p>
        {est && (
          <>
            <p className="mt-3 font-display text-3xl text-plum-700">
              {formatAED(est.unitMinFils, locale)} – {formatAED(est.unitMaxFils, locale)} <span className="text-sm">{ar ? "للسلة" : "each"}</span>
            </p>
            <p className="mt-2 text-sm text-muted">
              {ar ? "الإجمالي" : "Total"}: {formatAED(est.totalMinFils, locale)} – {formatAED(est.totalMaxFils, locale)}
            </p>
          </>
        )}
        <p className="mt-3 text-xs text-muted">{ar ? "تقدير فقط — يؤكّده فريقنا." : "Indicative only — confirmed by our team in your proposal."}</p>
      </aside>
    </div>
  );
}
