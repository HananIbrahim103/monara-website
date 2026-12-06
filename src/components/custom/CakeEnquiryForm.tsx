"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { formatAED } from "@/lib/money";
import { cakeSvg, colourHex } from "@/lib/cake-visual";
import { addonGroup, GROUP_LABEL, needsTopperText as wantsTopperText, toggleAddon, type AddonGroup } from "@/lib/cake-addons";
import { track } from "../site/SiteProvider";
import { AskWhatsApp } from "../site/Contact";
import { CloseIcon, PlusIcon } from "../ui/Icons";
import { Modal } from "../ui/Modal";
import { AddonCatalogue } from "./AddonCatalogue";

interface Opt {
  slug: string;
  name: string;
  extra?: string;
  priceFils?: number;
}
export interface CakeFormConfig {
  flavours: Opt[];
  fillings: Opt[];
  finishes: Opt[];
  sizes: (Opt & { servings: string })[];
  addons: Opt[];
}

/** Plain-English names used to describe a picked colour to the baker. */
const NAMES: [string, string][] = [
  ["Snow white", "#FFFFFF"], ["Ivory", "#FBF6EA"], ["Cream", "#EFE6D3"], ["Champagne", "#E9D8B4"], ["Nude", "#E3C3A8"], ["Latte", "#C8A27C"],
  ["Caramel", "#B07A45"], ["Chocolate", "#5A3524"], ["Espresso", "#3A2419"], ["Black", "#1E1A19"], ["Charcoal", "#4A4A4A"], ["Silver", "#C0C0C0"],
  ["Antique gold", "#B08D4A"], ["Gold", "#D4AF37"], ["Rose gold", "#C98E7E"], ["Copper", "#B87333"], ["Blush", "#E8C4BD"], ["Baby pink", "#F6C9D3"],
  ["Pink", "#EE8FA8"], ["Hot pink", "#E0457B"], ["Dusty rose", "#C98B8B"], ["Coral", "#F08A70"], ["Peach", "#EFCFB4"], ["Apricot", "#F4B183"],
  ["Red", "#C62F3A"], ["Burgundy", "#7A1F35"], ["Plum", "#4A1626"], ["Mauve", "#B784A7"], ["Lilac", "#C9A6D8"], ["Lavender", "#B8A7E0"],
  ["Purple", "#6B3FA0"], ["Navy", "#1F2A4D"], ["Royal blue", "#2C55B8"], ["Sky blue", "#9CCBEA"], ["Baby blue", "#C7E0F4"], ["Teal", "#2E7D7A"],
  ["Mint", "#BFE3CF"], ["Sage", "#A8B391"], ["Olive", "#556340"], ["Emerald", "#1F7A4D"], ["Forest", "#2F4A2F"], ["Lime", "#B8D36B"],
  ["Lemon", "#F7E27A"], ["Mustard", "#D9A830"], ["Orange", "#E8833A"], ["Terracotta", "#C0623F"], ["Taupe", "#A39182"], ["Grey", "#9A9A9A"],
];
const OCCASIONS = ["Birthday", "Anniversary", "Wedding", "Engagement", "Baby shower", "Gender reveal", "Graduation", "Eid", "Corporate", "Other"];
const SHAPES = ["Round", "Square", "Heart", "Number / letter", "Sculpted"];
const DIETARY = ["Sugar-free", "Dairy-free", "Gluten-free", "Eggless", "Vegan", "Nut-free"];
const KEY = "monara.cakeEnquiry";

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
  topperText: string;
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

const CATALOGUE: AddonGroup[] = ["toppers", "candles", "fruits"];
const isExtra = (slug: string) => CATALOGUE.includes(addonGroup(slug) as AddonGroup);

export function CakeEnquiryForm({ cfg, prefill }: { cfg: CakeFormConfig; prefill?: string }) {
  const locale = useLocale();
  const ar = locale === "ar";
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [s, setS] = useState<State>({
    description: prefill ?? "",
    images: [],
    occasion: "",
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
    topperText: "",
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
  const [est, setEst] = useState<{ startFils: number; earliest: string; tooEarly: boolean; servings: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [colourPop, setColourPop] = useState(false);
  const [extrasPop, setExtrasPop] = useState<AddonGroup | null>(null);
  const [review, setReview] = useState(false);
  const loaded = useRef(false);

  const decor = cfg.addons.filter((a) => !addonGroup(a.slug)); // flower/chocolate arrangements are for ready-made cakes
  const chosenExtras = cfg.addons.filter((a) => isExtra(a.slug) && s.addons.includes(a.slug));
  const needsTopperText = wantsTopperText(s.addons);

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

  // live starting price + earliest date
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
  const toggleExtra = (slug: string) => setS((x) => ({ ...x, addons: toggleAddon(x.addons, slug) }));

  const visual = useMemo(
    () => cakeSvg({ tiers: s.tiers, shape: s.shape, colours: s.colours, finishSlug: s.finishSlug, flavourSlug: s.customFlavour ? null : s.flavourSlug, addons: s.addons, message: s.messageOnCake, topperText: s.topperText }),
    [s.tiers, s.shape, s.colours, s.finishSlug, s.flavourSlug, s.customFlavour, s.addons, s.messageOnCake, s.topperText],
  );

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
    // Open the WhatsApp tab straight away (inside the click) so pop-up blockers allow it; we point it at the chat once the enquiry is saved.
    const chat = window.open("about:blank", "_blank");
    const res = await fetch("/api/cake-enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...s,
        locale,
        occasion: s.occasion || undefined,
        flavourSlug: s.customFlavour ? null : s.flavourSlug,
        customFlavour: s.customFlavour || null,
        fillingSlug: s.fillingSlug || null,
        finishSlug: s.finishSlug || null,
        companyName: s.companyName || undefined,
        emirate: s.fulfilment === "delivery" ? s.emirate : undefined,
        area: s.area || undefined,
        topperText: needsTopperText ? s.topperText || undefined : undefined,
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      track("cake_enquiry_submitted", { whatsappDelivered: d.whatsappDelivered });
      if (chat && d.makerChat) chat.location.href = d.makerChat;
      else chat?.close();
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
      router.push(`/custom-cake/${d.token}`);
    } else {
      chat?.close();
      setSending(false);
      setErr(d.error === "date_too_early" ? `The earliest possible date is ${d.earliest}.` : "Please check the highlighted details and try again.");
    }
  };

  const steps = ar ? ["الوصف", "الكيك", "التصميم", "التسليم", "بياناتك"] : ["Describe", "Your cake", "Design", "Delivery", "You"];
  const valid = [
    Boolean(s.occasion) && (s.description.trim().length > 5 || s.images.length > 0),
    Boolean(s.sizeSlug && (s.flavourSlug || s.customFlavour)),
    !needsTopperText || s.topperText.trim().length > 0,
    Boolean(s.date && !est?.tooEarly && (s.fulfilment === "pickup" || s.area)),
    Boolean(s.customerName && /\S+@\S+\.\S+/.test(s.email) && s.phone.length > 6 && s.consentShare && (s.customerType === "personal" || s.companyName)),
  ];
  const nm = (list: Opt[], slug: string) => list.find((x) => x.slug === slug)?.name ?? "";
  const size = cfg.sizes.find((z) => z.slug === s.sizeSlug);
  const reviewRows = (
    [
      [ar ? "المناسبة" : "Occasion", s.occasion],
      [ar ? "الوصف" : "Description", s.description.trim()],
      [ar ? "النكهة" : "Flavour", s.customFlavour || nm(cfg.flavours, s.flavourSlug)],
      [ar ? "الحشوة" : "Filling", nm(cfg.fillings, s.fillingSlug) || (ar ? "اقتراح صانع الكيك" : "Baker's suggestion")],
      [ar ? "التشطيب" : "Finish", nm(cfg.finishes, s.finishSlug)],
      [ar ? "الحجم" : "Size", size ? `${size.name} · ${ar ? "يكفي" : "serves"} ${size.servings}${s.tiers > 1 ? ` · ${s.tiers} ${ar ? "طبقات" : "tiers"}` : ""}` : ""],
      [ar ? "الشكل" : "Shape", s.shape],
      [ar ? "الألوان" : "Colours", s.colours.join("\n")],
      [ar ? "الثيم" : "Theme", s.theme],
      [ar ? "الكتابة" : "Writing", s.messageOnCake],
      [ar ? "الإضافات" : "Add-ons", cfg.addons.filter((a) => s.addons.includes(a.slug)).map((a) => a.name).join("\n")],
      [ar ? "نص التوبر" : "Topper text", needsTopperText ? s.topperText : ""],
      [ar ? "غذائي" : "Dietary", [...s.dietary, s.allergenNotes].filter(Boolean).join(", ")],
      [ar ? "التسليم" : s.fulfilment === "pickup" ? "Pickup" : "Delivery", [s.fulfilment === "pickup" ? (ar ? "استلام" : "From our studio") : `${s.area}, ${s.emirate.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}`, `${s.date} · ${s.slotLabel}`].join("\n")],
      [ar ? "الميزانية" : "Budget", s.budget],
      [ar ? "الاسم" : "Name", `${s.customerName}${s.customerType === "company" && s.companyName ? ` (${s.companyName}${s.needsInvoice ? ", invoice needed" : ""})` : ""}`],
      [ar ? "التواصل" : "Contact", `${s.phone}\n${s.email}`],
    ] as [string, string][]
  ).filter(([, x]) => x);
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm transition ${on ? "border-olive-800 bg-olive-800 text-logo-cream" : "border-cream-300 bg-[#fffdf8] hover:border-brass-500"}`;
  const card = (on: boolean) => `rounded-xl border p-4 text-start transition ${on ? "border-olive-800 ring-1 ring-olive-800" : "border-cream-300 bg-[#fffdf8] hover:border-brass-500"}`;
  const sevenDayNote = ar ? "تُطلب جميع الكيكات المخصّصة قبل 7 أيام على الأقل." : "All custom cakes need to be ordered at least 7 days in advance.";

  return (
    <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
      <div>
        <p className="mb-6 rounded-xl border border-brass-300/60 bg-[#fffdf8] px-4 py-3 text-sm text-olive-900">📅 {sevenDayNote}</p>
        <ol className="mb-8 flex gap-2" aria-label="Progress">
          {steps.map((label, i) => (
            <li key={label} className="flex-1">
              <button onClick={() => (i <= step || valid.slice(0, i).every(Boolean)) && setStep(i)} className="w-full text-start" aria-current={i === step ? "step" : undefined}>
                <span className={`block h-1 rounded-full ${i <= step ? "bg-olive-800" : "bg-cream-300"}`} />
                <span className={`mt-2 block text-[0.7rem] uppercase tracking-[0.14em] ${i === step ? "text-olive-800" : "text-muted"}`}>{label}</span>
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section className="grid gap-6">
            <h2 className="text-3xl">{ar ? "صف كيكة أحلامك" : "Describe your cake"}</h2>
            <div>
              <span className="label">
                {ar ? "ما المناسبة؟" : "What's the occasion?"} <span className="text-plum-600">*</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {OCCASIONS.map((o) => (
                  <button key={o} className={chip(s.occasion === o)} onClick={() => set("occasion", o)} aria-pressed={s.occasion === o}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <label>
              <span className="label">{ar ? "بكلماتك" : "In your own words"}</span>
              <textarea className="field" rows={5} value={s.description} onChange={(e) => set("description", e.target.value)} placeholder={ar ? "مثال: كيك من طبقتين بألوان البرقوقي والذهبي مع زهور طبيعية…" : "e.g. A two-tier cake in plum and gold with fresh roses, for my mother's 60th…"} />
            </label>
            <button type="button" onClick={dictate} className="self-start text-sm text-olive-800 underline underline-offset-4">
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
            <h2 className="text-3xl">{ar ? "اختر الكيك" : "Choose your cake"}</h2>
            <div>
              <span className="label">{ar ? "النكهة" : "Flavour"}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {cfg.flavours.map((f) => (
                  <button key={f.slug} className={card(!s.customFlavour && s.flavourSlug === f.slug)} onClick={() => setS((x) => ({ ...x, flavourSlug: f.slug, customFlavour: "" }))}>
                    <span className="font-display text-lg text-olive-800">{f.name}</span>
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
                  <option value="">{ar ? "اقتراح صانع الكيك" : "Baker's suggestion"}</option>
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
                    <span className="font-display text-xl text-olive-800">{z.name}</span>
                    <span className="block text-xs text-muted">{ar ? `يكفي ${z.servings}` : `Serves ${z.servings}`}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-3 text-sm">
                <span className="label !mb-0">{ar ? "عدد الطبقات" : "Tiers"}</span>
                {[1, 2, 3, 4].map((n) => (
                  <button key={n} className={chip(s.tiers === n)} onClick={() => set("tiers", n)} aria-pressed={s.tiers === n}>
                    {n}
                  </button>
                ))}
              </div>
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
                  <button key={o} className={chip(s.shape === o)} onClick={() => set("shape", o)} aria-pressed={s.shape === o}>
                    {o}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="label">{ar ? "ألوان الكيك" : "Cake colours"}</span>
              <div className="flex flex-wrap items-center gap-3">
                {s.colours.map((c) => (
                  <span key={c} className="flex items-center gap-2 rounded-full border border-cream-300 bg-[#fffdf8] py-1 ps-1 pe-2 text-sm">
                    <span className="h-7 w-7 rounded-full border border-cream-300" style={{ background: colourHex(c) ?? "#fff" }} />
                    {c.replace(/\s*\(#[0-9a-f]{6}\)/i, "")}
                    <button onClick={() => toggle("colours", c)} aria-label={`Remove ${c}`} className="rounded-full p-0.5 hover:bg-cream-100">
                      <CloseIcon size={12} />
                    </button>
                  </span>
                ))}
                <button className="btn btn-outline !min-h-10 !px-5 text-olive-800" onClick={() => setColourPop(true)}>
                  🎨 {s.colours.length ? (ar ? "إضافة ألوان" : "Add colours") : ar ? "اختر الألوان" : "Choose colours"}
                </button>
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
              <span className="label">{ar ? "التوبر والشموع والفواكه" : "Toppers, candles & fruit"}</span>
              <div className="flex flex-wrap items-center gap-2">
                {chosenExtras.map((a) => (
                  <span key={a.slug} className="flex items-center gap-2 rounded-full border border-olive-800 bg-olive-800 py-2 ps-4 pe-2 text-sm text-logo-cream">
                    {a.name} <span className="opacity-70">+{a.extra}</span>
                    <button onClick={() => toggle("addons", a.slug)} aria-label={`Remove ${a.name}`} className="rounded-full p-0.5 hover:bg-white/10">
                      <CloseIcon size={12} />
                    </button>
                  </span>
                ))}
                {CATALOGUE.map((g) => (
                  <button key={g} className="btn btn-outline !min-h-10 !px-5 text-olive-800" onClick={() => setExtrasPop(g)}>
                    {ar ? `تصفّح ${GROUP_LABEL[g][1]}` : `Browse ${GROUP_LABEL[g][0].toLowerCase()}`}
                  </button>
                ))}
              </div>
              {needsTopperText && (
                <label className="mt-3 block max-w-sm">
                  <span className="label">
                    {ar ? "النص على التوبر" : "Text for your topper"} <span className="text-plum-600">*</span>
                  </span>
                  <input className="field" maxLength={30} value={s.topperText} onChange={(e) => set("topperText", e.target.value)} placeholder={s.addons.includes("topper-number") ? "e.g. 30" : "e.g. Layla"} />
                </label>
              )}
            </div>

            <div>
              <span className="label">{ar ? "زينة إضافية" : "Prints & décor"}</span>
              <div className="flex flex-wrap gap-2">
                {decor.map((a) => (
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
              <label className="mt-3 block">
                <span className="label">{ar ? "حساسيات أخرى" : "Any other allergies"}</span>
                <input className="field" value={s.allergenNotes} onChange={(e) => set("allergenNotes", e.target.value)} placeholder="e.g. sesame, strawberries" />
              </label>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="grid gap-6">
            <h2 className="text-3xl">{ar ? "التوصيل أو الاستلام" : "Delivery or pickup"}</h2>
            <div>
              <div className="flex gap-2">
                {(["delivery", "pickup"] as const).map((f) => (
                  <button key={f} className={chip(s.fulfilment === f)} onClick={() => set("fulfilment", f)} aria-pressed={s.fulfilment === f}>
                    {f === "delivery" ? (ar ? "توصيل" : "Delivery") : ar ? "استلام من الاستوديو" : "Pickup from our studio"}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">
                {s.fulfilment === "delivery"
                  ? ar
                    ? "تُضاف رسوم توصيل حسب الموقع، ويؤكّدها صانع الكيك."
                    : "Additional delivery charges apply depending on your location — confirmed by our baker."
                  : ar
                    ? "مجاني — نرسل لك العنوان ووقت الاستلام عبر واتساب."
                    : "No charge — we'll send the studio address and pickup time on WhatsApp."}
              </p>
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
                <span className="mt-1 block text-xs text-olive-800">
                  {sevenDayNote}
                  {est && (ar ? ` أقرب موعد: ${est.earliest}` : ` Earliest: ${est.earliest}.`)}
                </span>
              </label>
              <label>
                <span className="label">{s.fulfilment === "pickup" ? (ar ? "وقت الاستلام" : "Pickup window") : ar ? "فترة التوصيل" : "Delivery window"}</span>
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
                ? "أوافق على مشاركة بياناتي وصوري مع صانع الكيك لدى مونارا عبر واتساب للرد على طلبي."
                : "I agree that my details and photos will be shared with Monàra's baker via WhatsApp so they can respond to my enquiry."}
            </label>
            <p className="text-xs leading-relaxed text-muted">
              {ar
                ? "اضغط تأكيد لرؤية بطاقة كيكتك بكل التفاصيل، ثم عدّلها أو أرسلها إلى صانع الكيك عبر واتساب."
                : "Press confirm to see your cake card with every detail. You can edit it, or send it to our baker on WhatsApp."}
            </p>
          </section>
        )}

        {err && (
          <p className="mt-5 rounded-xl bg-olive-100 p-3 text-sm text-olive-900" role="alert">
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
            <button className="btn btn-primary" disabled={!valid.every(Boolean)} onClick={() => setReview(true)}>
              {ar ? "تأكيد" : "Confirm"}
            </button>
          )}
        </div>
      </div>

      <aside className="grid h-fit gap-4 lg:sticky lg:top-[calc(var(--header-h)+24px)]" aria-live="polite">
        {/* Live preview */}
        <div className="overflow-hidden rounded-xl border border-cream-300 bg-[radial-gradient(ellipse_at_top,#fffdf8,#efe6d3)]">
          <div className="flex items-center justify-between px-5 pt-4">
            <p className="eyebrow text-brass-600">{ar ? "معاينة كيكتك" : "Your cake preview"}</p>
            <span className="text-[0.65rem] uppercase tracking-[0.14em] text-muted">{ar ? "رسم تقريبي" : "Sketch"}</span>
          </div>
          <div className="mx-auto max-w-[300px] px-4 pb-2" dangerouslySetInnerHTML={{ __html: visual }} role="img" aria-label={ar ? "معاينة تقريبية للكيك" : "Approximate preview of your cake"} />
        </div>

        {/* Starting price */}
        <div className="rounded-xl bg-cream-100 p-6">
          <p className="eyebrow text-brass-600">{ar ? "السعر يبدأ من" : "Starting price"}</p>
          <p className="mt-2 font-display text-4xl text-olive-800">{est ? `${ar ? "من" : "From"} ${formatAED(est.startFils, locale)}` : "…"}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {ar
              ? "مجموع أسعارنا القياسية لاختياراتك. تُضاف رسوم التصميم وأي متطلبات إضافية، ويؤكّدها صانع الكيك بعد إرسال طلبك."
              : "Our standard prices for your choices, added up. Charges for the design and any additional requirements are added on top and confirmed by our baker after you send your enquiry."}
          </p>
          {est && (
            <dl className="mt-4 grid gap-2 border-t border-cream-300 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{ar ? "يكفي" : "Serves"}</dt>
                <dd>{est.servings}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">{ar ? "أقرب موعد" : "Earliest date"}</dt>
                <dd>{est.earliest}</dd>
              </div>
              {s.fulfilment === "delivery" && <p className="text-xs text-muted">{ar ? "التوصيل غير مشمول — تُضاف رسوم حسب الموقع." : "Delivery not included — charged by location."}</p>}
            </dl>
          )}
        </div>

        {/* Baker confirmation disclaimer */}
        <div className="rounded-xl border border-plum-200 bg-plum-100/60 p-4 text-xs leading-relaxed text-plum-800">
          <p className="font-medium">{ar ? "تأكيد صانع الكيك" : "Baker confirmation"}</p>
          <p className="mt-1">
            {ar
              ? "يؤكّد صانع الكيك إمكانية تنفيذ الكيك كما وصفته بعد إرسال الطلب، وستصلك الموافقة عبر واتساب خلال يومين."
              : "Whether your cake can be made exactly as described is confirmed by our baker after your enquiry is sent. You'll receive that confirmation on WhatsApp within 2 days."}
          </p>
        </div>
        <AskWhatsApp className="btn btn-outline w-full text-olive-800" label={ar ? "اسأل عن الكيك" : "Ask our cake studio"} />
      </aside>

      {colourPop && <ColourPicker selected={s.colours} onToggle={(c) => toggle("colours", c)} onClose={() => setColourPop(false)} ar={ar} />}
      {extrasPop && (
        <Modal
          title={ar ? "التوبر والشموع والفواكه" : "Toppers, candles & fruit"}
          onClose={() => setExtrasPop(null)}
          footer={
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted">{ar ? "توبر واحد لكل كيك · يمكن الجمع بين الشموع والفواكه" : "One topper per cake · candles and fruit can be combined"}</span>
              <button className="btn btn-primary" onClick={() => setExtrasPop(null)}>
                {ar ? "تم" : "Done"}
              </button>
            </div>
          }
        >
          <AddonCatalogue groups={CATALOGUE} options={cfg.addons.map((a) => ({ slug: a.slug, name: a.name, priceFils: a.priceFils ?? 0 }))} selected={s.addons} onToggle={toggleExtra} locale={locale} start={extrasPop} topperText={s.topperText} onTopperText={(x) => set("topperText", x)} />
        </Modal>
      )}
      {review && <ReviewCard rows={reviewRows} visual={visual} images={s.images.map((im) => im.url)} price={est ? `${ar ? "من" : "From"} ${formatAED(est.startFils, locale)}` : "…"} sending={sending} error={err} onEdit={() => setReview(false)} onSend={submit} ar={ar} />}
    </div>
  );
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}
function hsvToHex(h: number, sat: number, v: number) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (v - v * sat * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return rgbToHex(f(5), f(3), f(1));
}
function hexToHsv(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, max ? d / max : 0, max];
}
/** Closest plain-English name, so the baker gets "Dusty rose (#C98B8B)" and not only a code. */
function colourName(hex: string) {
  const c = parseInt(hex.slice(1), 16);
  const dist = (o: string) => {
    const x = parseInt(o.slice(1), 16);
    return ((c >> 16) - (x >> 16)) ** 2 + (((c >> 8) & 255) - ((x >> 8) & 255)) ** 2 + ((c & 255) - (x & 255)) ** 2;
  };
  return NAMES.reduce((a, b) => (dist(b[1]) < dist(a[1]) ? b : a))[0];
}

/** Free colour picker: shade square + hue bar + lighter/darker strip + hex code. Any colour can be chosen. */
function ColourPicker({ selected, onToggle, onClose, ar }: { selected: string[]; onToggle: (c: string) => void; onClose: () => void; ar: boolean }) {
  const [[h, sat, v], setHsv] = useState<[number, number, number]>(() => hexToHsv("#C98B8B"));
  const hex = hsvToHex(h, sat, v);
  const [typed, setTyped] = useState(hex);
  useEffect(() => setTyped(hex), [hex]);
  const value = `${colourName(hex)} (${hex})`;
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    setHsv(([hh]) => [hh, x, 1 - y]);
  };
  const shades = [0.25, 0.4, 0.55, 0.7, 0.85, 1].map((k) => hsvToHex(h, Math.max(sat, 0.15), k)).concat([0.75, 0.5, 0.3, 0.15].map((k) => hsvToHex(h, sat * k, 1)));
  return (
    <Modal
      title={ar ? "اختر ألوان الكيك" : "Pick your cake colours"}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted">{ar ? `${selected.length} مختارة` : `${selected.length} selected`}</span>
          <button className="btn btn-primary" onClick={onClose}>
            {ar ? "تم" : "Done"}
          </button>
        </div>
      }
    >
      <p className="mb-4 text-sm text-muted">{ar ? "اسحب لاختيار أي لون ودرجة، ثم أضفه. يستخدم الأول للطبقة السفلى." : "Drag to find any colour and shade, then add it. The first colour is used for the bottom tier in the preview."}</p>
      <div className="grid gap-6 sm:grid-cols-[1fr_220px]" dir="ltr">
        <div>
          <div
            className="relative h-56 w-full cursor-crosshair touch-none rounded-lg"
            style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${h} 100% 50%))` }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              pick(e);
            }}
            onPointerMove={(e) => e.buttons > 0 && pick(e)}
            role="slider"
            tabIndex={0}
            aria-label={ar ? "الدرجة" : "Shade"}
            aria-valuenow={Math.round(sat * 100)}
            aria-valuetext={hex}
            onKeyDown={(e) => {
              const d = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[e.key];
              if (!d) return;
              e.preventDefault();
              setHsv(([hh, a, b]) => [hh, Math.max(0, Math.min(1, a + d[0])), Math.max(0, Math.min(1, b + d[1]))]);
            }}
          >
            <span className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,.4)]" style={{ left: `${sat * 100}%`, top: `${(1 - v) * 100}%`, background: hex }} />
          </div>
          <input
            type="range"
            min={0}
            max={359}
            value={Math.round(h)}
            onChange={(e) => setHsv(([, a, b]) => [Number(e.target.value), a, b])}
            aria-label={ar ? "اللون" : "Colour"}
            className="mt-4 h-4 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgba(0,0,0,.45)]"
            style={{ background: "linear-gradient(to right,#f00,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00)" }}
          />
          <p className="mt-4 text-xs text-muted">{ar ? "أفتح / أغمق" : "Lighter / darker shades"}</p>
          <div className="mt-2 grid grid-cols-10 gap-1.5">
            {shades.map((c, n) => (
              <button key={n} type="button" onClick={() => setHsv(hexToHsv(c))} className="h-8 rounded border border-black/10" style={{ background: c }} aria-label={c} />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="h-24 rounded-lg border border-cream-300" style={{ background: hex }} />
          <p className="text-sm">{colourName(hex)}</p>
          <label>
            <span className="label">{ar ? "رمز اللون" : "Colour code"}</span>
            <input
              className="field font-mono"
              value={typed}
              maxLength={7}
              onChange={(e) => {
                const x = e.target.value.toUpperCase();
                setTyped(x);
                if (/^#[0-9A-F]{6}$/.test(x)) setHsv(hexToHsv(x));
              }}
            />
          </label>
          <button className="btn btn-primary" disabled={selected.includes(value) || selected.length >= 8} onClick={() => onToggle(value)}>
            <PlusIcon size={16} /> {ar ? "أضف هذا اللون" : "Add this colour"}
          </button>
        </div>
      </div>
      {selected.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2 border-t border-cream-200 pt-5">
          {selected.map((c) => (
            <button key={c} onClick={() => onToggle(c)} className="flex items-center gap-2 rounded-full border border-cream-300 bg-[#fffdf8] py-1 pe-3 ps-1 text-sm" aria-label={`Remove ${c}`}>
              <span className="h-7 w-7 rounded-full border border-cream-300" style={{ background: colourHex(c) ?? "#fff" }} />
              {c.replace(/\s*\(#[0-9a-f]{6}\)/i, "")} <CloseIcon size={12} />
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

/** Everything the customer chose, on one card, before anything is sent. */
function ReviewCard({ rows, visual, images, price, sending, error, onEdit, onSend, ar }: { rows: [string, string][]; visual: string; images: string[]; price: string; sending: boolean; error: string | null; onEdit: () => void; onSend: () => void; ar: boolean }) {
  return (
    <Modal
      title={ar ? "بطاقة كيكتك" : "Your cake card"}
      onClose={() => !sending && onEdit()}
      footer={
        <div>
          {error && (
            <p className="mb-3 bg-olive-100 p-3 text-sm text-olive-900" role="alert">
              {error}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <button className="btn btn-outline text-olive-800" onClick={onEdit} disabled={sending}>
              {ar ? "تعديل التفاصيل" : "Edit details"}
            </button>
            <button className="btn btn-primary" onClick={onSend} disabled={sending}>
              {sending ? "…" : ar ? "تأكيد وإرسال عبر واتساب" : "Confirm & send on WhatsApp"}
            </button>
          </div>
        </div>
      }
    >
      <div className="border border-brass-300 bg-[#fffdf8]">
        <div className="bg-olive-700 py-5 text-center text-logo-cream">
          <p className="font-display text-2xl tracking-[0.2em]">MONÀRA</p>
          <p className="mt-1 text-[0.65rem] uppercase tracking-[0.3em]">{ar ? "طلب كيك" : "Cake enquiry card"}</p>
        </div>
        <div className="grid gap-6 p-5 sm:grid-cols-[220px_1fr] sm:p-7">
          <div>
            <div className="rounded-lg bg-[radial-gradient(ellipse_at_top,#fffdf8,#efe6d3)] p-3" dangerouslySetInnerHTML={{ __html: visual }} role="img" aria-label={ar ? "رسم الكيك" : "Sketch of your cake"} />
            <p className="mt-4 text-xs uppercase tracking-[0.14em] text-muted">{ar ? "السعر يبدأ من" : "Starting price"}</p>
            <p className="font-display text-3xl text-olive-800">{price}</p>
            <p className="mt-1 text-xs text-muted">{ar ? "قبل رسوم التصميم" : "Before design charges"}</p>
          </div>
          <dl className="grid content-start gap-2.5 text-sm">
            {rows.map(([k, val]) => (
              <div key={k} className="grid grid-cols-[118px_1fr] gap-3 border-b border-cream-200 pb-2.5 last:border-0">
                <dt className="text-xs uppercase tracking-[0.1em] text-muted">{k}</dt>
                <dd className="whitespace-pre-line break-words">{val}</dd>
              </div>
            ))}
          </dl>
        </div>
        {images.length > 0 && (
          <div className="border-t border-cream-200 p-5 sm:p-7">
            <p className="mb-3 text-xs uppercase tracking-[0.14em] text-muted">{ar ? "صورك الملهمة" : "Your inspiration images"}</p>
            <div className="grid grid-cols-3 gap-3">
              {images.map((u) => (
                <div key={u} className="relative aspect-square overflow-hidden rounded-lg">
                  <Image src={u} alt="" fill sizes="220px" className="object-cover" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

interface SpeechRec {
  lang: string;
  start(): void;
  onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void;
  onend: () => void;
}
