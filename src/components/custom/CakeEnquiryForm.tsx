"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { formatAED } from "@/lib/money";
import { track } from "../site/SiteProvider";
import { AskWhatsApp } from "../site/Contact";
import { CheckIcon, CloseIcon, PlusIcon } from "../ui/Icons";

interface Opt {
  slug: string;
  name: string;
  extra?: string;
}
export interface CakeFormConfig {
  flavours: Opt[];
  fillings: Opt[];
  finishes: Opt[];
  sizes: (Opt & { servings: string })[];
  addons: Opt[];
}

const SWATCHES = [
  ["Plum", "#4A1626"],
  ["Olive", "#556340"],
  ["Antique gold", "#B08D4A"],
  ["Cream", "#EFE6D3"],
  ["Blush", "#E8C4BD"],
  ["Peach", "#EFCFB4"],
  ["Ivory", "#FBF6EA"],
  ["Sage", "#A8B391"],
  ["Burgundy", "#7A1F35"],
  ["Black", "#1E1A19"],
] as const;
const OCCASIONS = ["Birthday", "Anniversary", "Corporate", "Baby shower", "Wedding", "Other"];
const SHAPES = ["Round", "Square", "Heart", "Number / letter", "Sculpted"];
const DIETARY = ["Eggless", "Vegan", "Nut-free", "Sugar-reduced"];
const KEY = "monarch.cakeEnquiry";

type State = {
  description: string;
  images: { key: string; url: string }[];
  occasion: string;
  flavourSlug: string;
  customFlavour: string;
  fillingSlug: string;
  finishSlug: string;
  sizeSlug: string;
  tiers: number;
  shape: string;
  colours: string[];
  theme: string;
  messageOnCake: string;
  addons: string[];
  dietary: string[];
  allergenNotes: string;
  fulfilment: "delivery" | "pickup";
  emirate: string;
  area: string;
  date: string;
  slotLabel: string;
  budget: string;
  customerType: "personal" | "company";
  companyName: string;
  needsInvoice: boolean;
  customerName: string;
  email: string;
  phone: string;
  consentShare: boolean;
};

export function CakeEnquiryForm({ cfg, prefill }: { cfg: CakeFormConfig; prefill?: string }) {
  const locale = useLocale();
  const ar = locale === "ar";
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [s, setS] = useState<State>({
    description: prefill ?? "",
    images: [],
    occasion: "Birthday",
    flavourSlug: cfg.flavours[0]?.slug ?? "",
    customFlavour: "",
    fillingSlug: "",
    finishSlug: cfg.finishes[0]?.slug ?? "",
    sizeSlug: cfg.sizes[1]?.slug ?? cfg.sizes[0]?.slug ?? "",
    tiers: 1,
    shape: "Round",
    colours: [],
    theme: "",
    messageOnCake: "",
    addons: [],
    dietary: [],
    allergenNotes: "",
    fulfilment: "delivery",
    emirate: "dubai",
    area: "",
    date: "",
    slotLabel: "14:00 – 18:00",
    budget: "",
    customerType: "personal",
    companyName: "",
    needsInvoice: false,
    customerName: "",
    email: "",
    phone: "",
    consentShare: false,
  });
  const [est, setEst] = useState<{ minFils: number; maxFils: number; earliest: string; rush: boolean; tooEarly: boolean; servings: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const loaded = useRef(false);

  // restore / save progress
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved && !prefill) setS((x) => ({ ...x, ...saved, consentShare: false }));
    } catch {
      /* ignore */
    }
    loaded.current = true;
    track("cake_enquiry_started");
  }, [prefill]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  }, [s]);

  // live estimate
  useEffect(() => {
    const id = setTimeout(() => {
      fetch("/api/cake-enquiries/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flavourSlug: s.customFlavour ? null : s.flavourSlug, customFlavour: s.customFlavour || null, fillingSlug: s.fillingSlug || null, finishSlug: s.finishSlug || null, sizeSlug: s.sizeSlug, tiers: s.tiers, addons: s.addons, fulfilment: s.fulfilment, emirate: s.emirate, date: s.date || null }),
      })
        .then((r) => r.json())
        .then((d) => d.earliest && setEst(d));
    }, 250);
    return () => clearTimeout(id);
  }, [s.flavourSlug, s.customFlavour, s.fillingSlug, s.finishSlug, s.sizeSlug, s.tiers, s.addons, s.fulfilment, s.emirate, s.date]);

  const set = <K extends keyof State>(k: K, v: State[K]) => setS((x) => ({ ...x, [k]: v }));
  const toggle = (k: "colours" | "addons" | "dietary", v: string) => setS((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));

  const upload = async (files: FileList | null) => {
    if (!files) return;
    setUploading(true);
    setErr(null);
    for (const f of Array.from(files).slice(0, 6 - s.images.length)) {
      const fd = new FormData();
      fd.append("file", f);
      const r = await fetch("/api/uploads", { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.ok) setS((x) => ({ ...x, images: [...x.images, d] }));
      else setErr(d.error === "file_too_large" ? "Images must be under 8 MB." : "Please upload JPG, PNG, WebP or HEIC images.");
    }
    setUploading(false);
    track("cake_enquiry_image_uploaded");
  };

  const dictate = () => {
    const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const SR = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!SR) return setErr("Voice input isn't supported in this browser.");
    const rec = new SR();
    rec.lang = ar ? "ar-AE" : "en-GB";
    rec.onresult = (e) => set("description", `${s.description} ${e.results[0][0].transcript}`.trim());
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const submit = async () => {
    setSending(true);
    setErr(null);
    const res = await fetch("/api/cake-enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...s,
        locale,
        flavourSlug: s.customFlavour ? null : s.flavourSlug,
        customFlavour: s.customFlavour || null,
        fillingSlug: s.fillingSlug || null,
        finishSlug: s.finishSlug || null,
        companyName: s.companyName || undefined,
        emirate: s.fulfilment === "delivery" ? s.emirate : undefined,
        area: s.area || undefined,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      track("cake_enquiry_submitted", { whatsappDelivered: d.whatsappDelivered });
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
      router.push(`/custom-cake/${d.token}`);
    } else {
      setSending(false);
      setErr(d.error === "date_too_early" ? `The earliest possible date is ${d.earliest}.` : "Please check the highlighted details and try again.");
    }
  };

  const steps = ar ? ["الوصف", "الكيك", "التفاصيل", "التسليم", "بياناتك"] : ["Describe", "Your cake", "Details", "Delivery", "You"];
  const valid = [
    s.description.trim().length > 5 || s.images.length > 0,
    Boolean(s.sizeSlug && (s.flavourSlug || s.customFlavour)),
    true,
    Boolean(s.date && !est?.tooEarly && (s.fulfilment === "pickup" || s.area)),
    Boolean(s.customerName && /\S+@\S+\.\S+/.test(s.email) && s.phone.length > 6 && s.consentShare && (s.customerType === "personal" || s.companyName)),
  ];
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm transition ${on ? "border-plum-700 bg-plum-700 text-logo-cream" : "border-cream-300 bg-[#fffdf8] hover:border-brass-500"}`;
  const card = (on: boolean) => `rounded-2xl border p-4 text-start transition ${on ? "border-plum-700 ring-1 ring-plum-700" : "border-cream-300 bg-[#fffdf8] hover:border-brass-500"}`;

  return (
    <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
      <div>
        <ol className="mb-8 flex gap-2" aria-label="Progress">
          {steps.map((label, i) => (
            <li key={label} className="flex-1">
              <button onClick={() => (i <= step || valid.slice(0, i).every(Boolean)) && setStep(i)} className="w-full text-start" aria-current={i === step ? "step" : undefined}>
                <span className={`block h-1 rounded-full ${i <= step ? "bg-plum-700" : "bg-cream-300"}`} />
                <span className={`mt-2 block text-[0.7rem] uppercase tracking-[0.14em] ${i === step ? "text-plum-700" : "text-muted"}`}>{label}</span>
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section className="grid gap-5">
            <h2 className="text-3xl">{ar ? "صف كيكة أحلامك" : "Describe your cake"}</h2>
            <label>
              <span className="label">{ar ? "بكلماتك" : "In your own words"}</span>
              <textarea className="field" rows={6} value={s.description} onChange={(e) => set("description", e.target.value)} placeholder={ar ? "مثال: كيك من طبقتين بألوان البرقوقي والذهبي مع زهور طبيعية…" : "e.g. A two-tier cake in plum and gold with fresh roses, for my mother's 60th…"} />
            </label>
            <button type="button" onClick={dictate} className="self-start text-sm text-plum-700 underline underline-offset-4">
              {listening ? "…" : ar ? "🎙 إملاء صوتي" : "🎙 Dictate instead"}
            </button>
            <div>
              <span className="label">{ar ? "صور ملهمة (حتى 6)" : "Inspiration images (up to 6)"}</span>
              <div className="flex flex-wrap gap-3">
                {s.images.map((im) => (
                  <div key={im.key} className="relative h-24 w-24 overflow-hidden rounded-xl">
                    <Image src={im.url} alt="" fill sizes="96px" className="object-cover" />
                    <button onClick={() => set("images", s.images.filter((x) => x.key !== im.key))} className="absolute end-1 top-1 rounded-full bg-cream-50/90 p-1" aria-label="Remove image">
                      <CloseIcon size={12} />
                    </button>
                  </div>
                ))}
                {s.images.length < 6 && (
                  <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-brass-500 text-xs text-muted hover:bg-cream-100">
                    <PlusIcon />
                    {uploading ? "…" : ar ? "إضافة" : "Add"}
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
                  </label>
                )}
              </div>
              <p className="mt-2 text-xs text-muted">JPG, PNG, WebP or HEIC · max 8 MB · location data is removed.</p>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="grid gap-7">
            <h2 className="text-3xl">{ar ? "اختر التفاصيل" : "Choose the details"}</h2>
            <div>
              <span className="label">{ar ? "المناسبة" : "Occasion"}</span>
              <div className="flex flex-wrap gap-2">
                {OCCASIONS.map((o) => (
                  <button key={o} className={chip(s.occasion === o)} onClick={() => set("occasion", o)} aria-pressed={s.occasion === o}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">{ar ? "النكهة" : "Flavour"}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {cfg.flavours.map((f) => (
                  <button key={f.slug} className={card(!s.customFlavour && s.flavourSlug === f.slug)} onClick={() => setS((x) => ({ ...x, flavourSlug: f.slug, customFlavour: "" }))}>
                    <span className="font-display text-lg text-plum-700">{f.name}</span>
                    {f.extra && <span className="block text-xs text-muted">{f.extra}</span>}
                  </button>
                ))}
              </div>
              <label className="mt-3 block">
                <span className="text-sm text-muted">{ar ? "نكهة مخصّصة — سأصفها" : "Custom flavour — I'll describe it"}</span>
                <input className="field mt-1" value={s.customFlavour} onChange={(e) => set("customFlavour", e.target.value)} placeholder="e.g. Saffron & cardamom" />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">{ar ? "الحشوة" : "Filling"}</span>
                <select className="field" value={s.fillingSlug} onChange={(e) => set("fillingSlug", e.target.value)}>
                  <option value="">{ar ? "اقتراح صانع الكيك" : "Cake maker's suggestion"}</option>
                  {cfg.fillings.map((f) => (
                    <option key={f.slug} value={f.slug}>
                      {f.name}
                      {f.extra ? ` (${f.extra})` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="label">{ar ? "التشطيب" : "Finish"}</span>
                <select className="field" value={s.finishSlug} onChange={(e) => set("finishSlug", e.target.value)}>
                  {cfg.finishes.map((f) => (
                    <option key={f.slug} value={f.slug}>
                      {f.name}
                      {f.extra ? ` (${f.extra})` : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div>
              <span className="label">{ar ? "الحجم" : "Size"}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {cfg.sizes.map((z) => (
                  <button key={z.slug} className={card(s.sizeSlug === z.slug)} onClick={() => set("sizeSlug", z.slug)}>
                    <span className="font-display text-xl text-plum-700">{z.name}</span>
                    <span className="block text-xs text-muted">{ar ? `يكفي ${z.servings}` : `Serves ${z.servings}`}</span>
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-3 text-sm">
                {ar ? "عدد الطبقات" : "Tiers"}
                <select className="field !min-h-9 !w-auto !py-1" value={s.tiers} onChange={(e) => set("tiers", Number(e.target.value))}>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="grid gap-7">
            <h2 className="text-3xl">{ar ? "الشكل والألوان والزينة" : "Shape, colours & decoration"}</h2>
            <div>
              <span className="label">{ar ? "الشكل" : "Shape"}</span>
              <div className="flex flex-wrap gap-2">
                {SHAPES.map((o) => (
                  <button key={o} className={chip(s.shape === o)} onClick={() => set("shape", o)}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">{ar ? "لوحة الألوان" : "Colour palette"}</span>
              <div className="flex flex-wrap gap-3">
                {SWATCHES.map(([name, hex]) => (
                  <button key={name} onClick={() => toggle("colours", name)} className="flex flex-col items-center gap-1 text-[0.7rem] text-muted" aria-pressed={s.colours.includes(name)}>
                    <span className={`flex h-11 w-11 items-center justify-center rounded-full border ${s.colours.includes(name) ? "ring-2 ring-plum-700 ring-offset-2" : "border-cream-300"}`} style={{ background: hex }}>
                      {s.colours.includes(name) && <CheckIcon size={16} className={["Cream", "Ivory", "Blush", "Peach"].includes(name) ? "text-plum-700" : "text-logo-cream"} />}
                    </span>
                    {name}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">{ar ? "الثيم" : "Theme"}</span>
                <input className="field" value={s.theme} onChange={(e) => set("theme", e.target.value)} placeholder="e.g. Botanical, Art Deco, company colours" />
              </label>
              <label>
                <span className="label">{ar ? "الكتابة على الكيك" : "Writing on the cake"}</span>
                <input className="field" maxLength={60} value={s.messageOnCake} onChange={(e) => set("messageOnCake", e.target.value)} />
              </label>
            </div>
            <div>
              <span className="label">{ar ? "إضافات" : "Toppers, prints & décor"}</span>
              <div className="flex flex-wrap gap-2">
                {cfg.addons.map((a) => (
                  <button key={a.slug} className={chip(s.addons.includes(a.slug))} onClick={() => toggle("addons", a.slug)} aria-pressed={s.addons.includes(a.slug)}>
                    {a.name} {a.extra && <span className="opacity-70">+{a.extra}</span>}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">{ar ? "احتياجات غذائية" : "Dietary needs"}</span>
              <div className="flex flex-wrap gap-2">
                {DIETARY.map((d) => (
                  <button key={d} className={chip(s.dietary.includes(d))} onClick={() => toggle("dietary", d)} aria-pressed={s.dietary.includes(d)}>
                    {d}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">{ar ? "تُؤكَّد مع صانع الكيك حيث يمكن تحقيقها فعلًا." : "Confirmed with our cake maker only where genuinely possible."}</p>
              <label className="mt-3 block">
                <span className="label">{ar ? "ملاحظات الحساسية" : "Allergen notes"}</span>
                <input className="field" value={s.allergenNotes} onChange={(e) => set("allergenNotes", e.target.value)} />
              </label>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="grid gap-6">
            <h2 className="text-3xl">{ar ? "التوصيل أو الاستلام" : "Delivery or pickup"}</h2>
            <div className="flex gap-2">
              {(["delivery", "pickup"] as const).map((f) => (
                <button key={f} className={chip(s.fulfilment === f)} onClick={() => set("fulfilment", f)}>
                  {f === "delivery" ? (ar ? "توصيل" : "Delivery") : ar ? "استلام" : "Pickup"}
                </button>
              ))}
            </div>
            {s.fulfilment === "delivery" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  <span className="label">{ar ? "الإمارة" : "Emirate"}</span>
                  <select className="field" value={s.emirate} onChange={(e) => set("emirate", e.target.value)}>
                    <option value="dubai">Dubai</option>
                    <option value="abu_dhabi">Abu Dhabi</option>
                    <option value="sharjah">Sharjah</option>
                    <option value="ajman">Ajman</option>
                  </select>
                </label>
                <label>
                  <span className="label">{ar ? "المنطقة" : "Area"}</span>
                  <input className="field" value={s.area} onChange={(e) => set("area", e.target.value)} />
                </label>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">{ar ? "التاريخ" : "Date"}</span>
                <input type="date" className="field" min={est?.earliest} value={s.date} onChange={(e) => set("date", e.target.value)} aria-invalid={est?.tooEarly} />
                {est && <span className="mt-1 block text-xs text-olive-800">{ar ? `أقرب موعد متاح: ${est.earliest}` : `Earliest available: ${est.earliest}`}</span>}
              </label>
              <label>
                <span className="label">{ar ? "الفترة" : "Time window"}</span>
                <select className="field" value={s.slotLabel} onChange={(e) => set("slotLabel", e.target.value)}>
                  <option>10:00 – 14:00</option>
                  <option>14:00 – 18:00</option>
                  <option>18:00 – 22:00</option>
                </select>
              </label>
            </div>
            <label>
              <span className="label">{ar ? "الميزانية (اختياري)" : "Budget (optional)"}</span>
              <select className="field" value={s.budget} onChange={(e) => set("budget", e.target.value)}>
                <option value="">—</option>
                <option>Under AED 300</option>
                <option>AED 300–600</option>
                <option>AED 600–1,000</option>
                <option>AED 1,000+</option>
              </select>
            </label>
          </section>
        )}

        {step === 4 && (
          <section className="grid gap-5">
            <h2 className="text-3xl">{ar ? "بياناتك" : "Your details"}</h2>
            <div className="flex gap-2">
              {(["personal", "company"] as const).map((c) => (
                <button key={c} className={chip(s.customerType === c)} onClick={() => set("customerType", c)}>
                  {c === "personal" ? (ar ? "شخصي" : "Personal") : ar ? "شركة" : "Company"}
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">{ar ? "الاسم" : "Name"}</span>
                <input className="field" autoComplete="name" value={s.customerName} onChange={(e) => set("customerName", e.target.value)} />
              </label>
              <label>
                <span className="label">{ar ? "الجوال (واتساب)" : "Mobile (WhatsApp)"}</span>
                <input className="field" type="tel" dir="ltr" placeholder="+971" value={s.phone} onChange={(e) => set("phone", e.target.value)} />
              </label>
              <label>
                <span className="label">Email</span>
                <input className="field" type="email" dir="ltr" value={s.email} onChange={(e) => set("email", e.target.value)} />
              </label>
              {s.customerType === "company" && (
                <label>
                  <span className="label">{ar ? "اسم الشركة" : "Company name"}</span>
                  <input className="field" value={s.companyName} onChange={(e) => set("companyName", e.target.value)} />
                </label>
              )}
            </div>
            {s.customerType === "company" && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-olive-700" checked={s.needsInvoice} onChange={(e) => set("needsInvoice", e.target.checked)} /> {ar ? "أحتاج فاتورة باسم الشركة" : "Corporate invoice needed"}
              </label>
            )}
            <label className="flex items-start gap-2 rounded-xl bg-cream-100 p-4 text-sm">
              <input type="checkbox" className="mt-1 accent-olive-700" checked={s.consentShare} onChange={(e) => set("consentShare", e.target.checked)} />
              {ar
                ? "أوافق على مشاركة بياناتي وصوري مع صانع الكيك لدى مونارك عبر واتساب للرد على طلبي."
                : "I agree that my details and photos will be shared with Monarch's cake maker via WhatsApp so they can respond to my enquiry."}
            </label>
          </section>
        )}

        {err && (
          <p className="mt-5 rounded-xl bg-plum-100 p-3 text-sm text-plum-800" role="alert">
            {err}
          </p>
        )}
        <div className="mt-8 flex items-center justify-between gap-3">
          {step > 0 ? (
            <button className="btn btn-outline text-ink" onClick={() => setStep(step - 1)}>
              {ar ? "رجوع" : "Back"}
            </button>
          ) : (
            <span />
          )}
          {step < 4 ? (
            <button className="btn btn-primary" disabled={!valid[step]} onClick={() => setStep(step + 1)}>
              {ar ? "متابعة" : "Continue"}
            </button>
          ) : (
            <button className="btn btn-plum" disabled={!valid.every(Boolean) || sending} onClick={submit}>
              {sending ? "…" : ar ? "أرسل الطلب" : "Send enquiry"}
            </button>
          )}
        </div>
      </div>

      <aside className="h-fit rounded-[22px] bg-cream-100 p-6 lg:sticky lg:top-[calc(var(--header-h)+24px)]" aria-live="polite">
        <p className="eyebrow text-brass-600">{ar ? "تقدير مبدئي" : "Estimated price"}</p>
        <p className="mt-3 font-display text-4xl text-plum-700">{est ? `${formatAED(est.minFils, locale)} – ${formatAED(est.maxFils, locale)}` : "…"}</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          {ar ? "تقدير فقط، يخضع لتأكيد صانع الكيك. لا يتم تحصيل أي مبلغ قبل موافقتك." : "An estimate only, subject to confirmation by our cake maker. Nothing is charged until you approve the final design and price."}
        </p>
        {est && (
          <dl className="mt-5 grid gap-2 border-t border-cream-300 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{ar ? "يكفي" : "Serves"}</dt>
              <dd>{est.servings}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{ar ? "أقرب موعد" : "Earliest date"}</dt>
              <dd>{est.earliest}</dd>
            </div>
            {est.rush && <p className="text-xs text-plum-700">{ar ? "طلب عاجل — قد تُضاف رسوم." : "Rush order — a rush fee is included in the estimate."}</p>}
          </dl>
        )}
        <div className="mt-6">
          <AskWhatsApp className="btn btn-outline w-full text-olive-800" label={ar ? "اسأل عن الكيك" : "Ask our cake studio"} />
        </div>
      </aside>
    </div>
  );
}

interface SpeechRec {
  lang: string;
  start(): void;
  onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void;
  onend: () => void;
}
