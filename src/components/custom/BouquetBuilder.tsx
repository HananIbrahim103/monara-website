"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { formatAED } from "@/lib/money";
import { waLink } from "@/lib/contact";
import type { ProductCardData } from "@/lib/catalog";
import { BOUQUET_OCCASIONS, FLOWERS, PACKAGING, bouquetPrice, bouquetSvg, flowerBySlug, flowerPhoto, meanings, type PackagingKey, type Stem } from "@/lib/bouquet";
import { ProductCard } from "../product/ProductCard";
import { track, useSite } from "../site/SiteProvider";
import { CheckIcon, MinusIcon, PlusIcon } from "../ui/Icons";

const KEY = "monara.bouquet";
const PACK_CATEGORY: Record<PackagingKey, string> = { "round-box": "box-of-flowers", "square-box": "box-of-flowers", wrap: "bouquets", vase: "flower-vases" };

/**
 * Build-a-bouquet: occasion → flowers (with pictures, any quantity) → packaging → meaning card & message.
 * The preview and estimate update live; the finished bouquet is sent to our florist on WhatsApp.
 */
export function BouquetBuilder() {
  const locale = useLocale();
  const ar = locale === "ar";
  const { contact } = useSite();
  const [occasion, setOccasion] = useState("");
  const [stems, setStems] = useState<Stem[]>([]);
  const [colourOf, setColourOf] = useState<Record<string, string>>(() => Object.fromEntries(FLOWERS.map((f) => [f.slug, f.colours[0].key])));
  const [packaging, setPackaging] = useState<PackagingKey>("wrap");
  const [includeMeanings, setIncludeMeanings] = useState(true);
  const [message, setMessage] = useState("");
  const [details, setDetails] = useState({ name: "", phone: "", date: "", emirate: "Dubai", area: "" });
  const [sent, setSent] = useState(false);
  const [suggested, setSuggested] = useState<ProductCardData[]>([]);
  const [loaded, setLoaded] = useState(false);

  // restore / save
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (s) {
        setOccasion(s.occasion ?? "");
        setStems(s.stems ?? []);
        setPackaging(s.packaging ?? "wrap");
        setIncludeMeanings(s.includeMeanings ?? true);
        setMessage(s.message ?? "");
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
    track("bouquet_builder_started");
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ occasion, stems, packaging, includeMeanings, message }));
    } catch {
      /* ignore */
    }
  }, [loaded, occasion, stems, packaging, includeMeanings, message]);

  const qtyOf = (flower: string, colour: string) => stems.find((s) => s.flower === flower && s.colour === colour)?.qty ?? 0;
  const change = (flower: string, colour: string, delta: number) =>
    setStems((list) => {
      const i = list.findIndex((s) => s.flower === flower && s.colour === colour);
      if (i < 0) return delta > 0 ? [...list, { flower, colour, qty: delta }] : list;
      const qty = Math.max(0, Math.min(500, list[i].qty + delta));
      return qty ? list.map((s, k) => (k === i ? { ...s, qty } : s)) : list.filter((_, k) => k !== i);
    });

  const price = bouquetPrice(stems, packaging);
  const stemCount = stems.reduce((n, s) => n + s.qty, 0);
  const preview = useMemo(() => bouquetSvg(stems, packaging), [stems, packaging]);
  const cardLines = meanings(stems);
  const occ = BOUQUET_OCCASIONS.find((o) => o.label === occasion);
  const pack = PACKAGING.find((p) => p.key === packaging)!;

  // Suggestions: our ready-made flowers closest to the current choices
  const flowerNames = [...new Set(stems.map((s) => flowerBySlug(s.flower)?.name.toLowerCase().replace(/'s.*/, "") ?? ""))];
  const colourNames = [...new Set(stems.map((s) => flowerBySlug(s.flower)?.colours.find((c) => c.key === s.colour)?.name.toLowerCase() ?? ""))];
  useEffect(() => {
    const id = setTimeout(async () => {
      const q = (p: Record<string, string>) => fetch(`/api/products?${new URLSearchParams({ locale, limit: "24", ...p })}`).then((r) => r.json()).then((d) => (d.products ?? []) as ProductCardData[]).catch(() => []);
      const cat = PACK_CATEGORY[packaging];
      let pool = occ?.slug ? await q({ category: cat, occasion: occ.slug }) : [];
      if (pool.length < 4) pool = [...pool, ...(await q({ category: cat }))];
      if (pool.length < 4) pool = [...pool, ...(await q({ category: "flowers" }))];
      const seen = new Set<string>();
      const score = (p: ProductCardData) => {
        const n = p.name.toLowerCase();
        let sc = 0;
        for (const f of flowerNames) if (f && n.includes(f.replace(/s$/, ""))) sc += 4;
        for (const c of colourNames) if (c && n.includes(c)) sc += 2;
        if (price.totalFils) sc -= Math.abs(p.priceFils - price.totalFils) / Math.max(price.totalFils, 1);
        return sc;
      };
      setSuggested(
        pool
          .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
          .sort((a, b) => score(b) - score(a))
          .slice(0, 4),
      );
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packaging, occasion, flowerNames.join(), colourNames.join(), Math.round(price.totalFils / 5000), locale]);

  const summary = () =>
    [
      `Hello Monàra florist, I'd like to order this bouquet I designed on your website:`,
      ``,
      `Occasion: ${occasion || "—"}`,
      `Flowers (${stemCount} stems):`,
      ...stems.map((s) => {
        const f = flowerBySlug(s.flower)!;
        const c = f.colours.find((x) => x.key === s.colour)!;
        return `• ${s.qty} × ${f.colours.length > 1 ? `${c.name} ` : ""}${f.name}`;
      }),
      `Presentation: ${pack.name} (Monàra olive packaging)`,
      `Flower-meaning card: ${includeMeanings ? "Yes" : "No"}`,
      message ? `Message: “${message}”` : "",
      ``,
      `Estimated price: ${formatAED(price.totalFils, "en")} + delivery`,
      details.date ? `Date: ${details.date}` : "",
      `Deliver to: ${[details.area, details.emirate].filter(Boolean).join(", ")}`,
      `Name: ${details.name} · ${details.phone}`,
    ]
      .filter((l, k, arr) => l !== "" || arr[k - 1] !== "")
      .join("\n");

  const ready = Boolean(occasion && stemCount > 0 && details.name.trim() && details.phone.trim().length > 6);
  const send = async () => {
    const chat = window.open("about:blank", "_blank");
    const text = summary();
    fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "bouquet", name: details.name, phone: details.phone, topic: `Custom bouquet · ${occasion}`, message: text, pageUrl: location.href }),
    }).catch(() => {});
    const href = waLink(contact.whatsapp, text);
    if (chat) chat.location.href = href;
    else location.href = href;
    setSent(true);
    track("bouquet_sent", { stems: stemCount, valueFils: price.totalFils });
  };

  const stepTitle = (n: number, en: string, arT: string) => (
    <h2 className="flex items-center gap-3 text-3xl">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olive-700 font-sans text-sm text-logo-cream">{n}</span>
      {ar ? arT : en}
    </h2>
  );
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm transition ${on ? "border-olive-800 bg-olive-800 text-logo-cream" : "border-cream-300 bg-[#fffdf8] hover:border-brass-500"}`;

  return (
    <div>
    <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
      <div className="grid content-start gap-14">
        {/* 1 · Occasion */}
        <section className="grid gap-5">
          {stepTitle(1, "What's the occasion?", "ما المناسبة؟")}
          <div className="flex flex-wrap gap-2">
            {BOUQUET_OCCASIONS.map((o) => (
              <button key={o.label} className={chip(occasion === o.label)} onClick={() => setOccasion(o.label)} aria-pressed={occasion === o.label}>
                {ar ? o.labelAr : o.label}
              </button>
            ))}
          </div>
        </section>

        {/* 2 · Flowers */}
        <section className="grid gap-5">
          {stepTitle(2, "Pick your flowers", "اختر زهورك")}
          <p className="-mt-2 text-sm text-muted">{ar ? "اختر اللون ثم أضف أي عدد من السيقان." : "Choose a colour, then add as many stems as you like."}</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {FLOWERS.map((f) => {
              const colour = f.colours.find((c) => c.key === colourOf[f.slug]) ?? f.colours[0];
              const q = qtyOf(f.slug, colour.key);
              const total = stems.filter((s) => s.flower === f.slug).reduce((n, s) => n + s.qty, 0);
              return (
                <div key={f.slug} className={`flex flex-col overflow-hidden rounded-xl border transition ${total ? "border-olive-700 ring-1 ring-olive-700" : "border-cream-300"} bg-[#fffdf8]`}>
                  <div className="relative aspect-square bg-[radial-gradient(ellipse_at_center,#fffdf8,#efe6d3)]">
                    <Image src={flowerPhoto(f.slug, colour.key)} alt={`${colour.name} ${f.name}`} fill sizes="240px" className="object-contain p-5 drop-shadow-[0_8px_10px_rgba(43,34,32,.18)]" />
                  </div>
                  <div className="flex flex-1 flex-col p-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-display text-lg leading-tight text-olive-900">{ar ? f.nameAr : f.name}</p>
                      <p className="shrink-0 text-xs text-muted">{formatAED(f.priceFils, locale)}</p>
                    </div>
                    {f.colours.length > 1 && (
                      <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${f.name} colour`}>
                        {f.colours.map((c) => (
                          <button
                            key={c.key}
                            role="radio"
                            aria-checked={colour.key === c.key}
                            title={c.name}
                            onClick={() => setColourOf((x) => ({ ...x, [f.slug]: c.key }))}
                            className={`h-6 w-6 rounded-full border ${colour.key === c.key ? "ring-2 ring-olive-800 ring-offset-1" : "border-cream-300"}`}
                            style={{ background: c.hex }}
                          >
                            <span className="sr-only">{c.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <p className="mt-1 text-[0.7rem] text-muted">{f.colours.length > 1 ? colour.name : ""}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <button className="flex h-9 w-9 items-center justify-center rounded-full border border-cream-300 hover:border-olive-700 disabled:opacity-30" onClick={() => change(f.slug, colour.key, -1)} disabled={!q} aria-label={`Remove one ${colour.name} ${f.name}`}>
                        <MinusIcon size={16} />
                      </button>
                      <span className="min-w-8 text-center font-display text-xl text-olive-800" aria-live="polite">
                        {q}
                      </span>
                      <button className="flex h-9 w-9 items-center justify-center rounded-full bg-olive-700 text-logo-cream hover:bg-olive-800" onClick={() => change(f.slug, colour.key, 1)} aria-label={`Add one ${colour.name} ${f.name}`}>
                        <PlusIcon size={16} />
                      </button>
                    </div>
                    {total > q && <p className="mt-1 text-center text-[0.68rem] text-muted">{ar ? `${total} إجمالًا` : `${total} in total`}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3 · Presentation */}
        <section className="grid gap-5">
          {stepTitle(3, "How should we present it?", "كيف نقدّمها؟")}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PACKAGING.map((p) => (
              <button key={p.key} onClick={() => setPackaging(p.key)} aria-pressed={packaging === p.key} className={`overflow-hidden rounded-xl border text-start transition ${packaging === p.key ? "border-olive-800 ring-2 ring-olive-800" : "border-cream-300 hover:border-brass-500"}`}>
                <div className="bg-[radial-gradient(ellipse_at_center,#fffdf8,#efe6d3)] px-3 pt-2" dangerouslySetInnerHTML={{ __html: !loaded ? "" : bouquetSvg(stems.length ? stems : [{ flower: "rose", colour: "pink", qty: 5 }, { flower: "eucalyptus", colour: "silver", qty: 2 }], p.key) }} />
                <div className="p-3">
                  <p className="text-sm text-ink">{ar ? p.nameAr : p.name}</p>
                  <p className="text-xs text-muted">+{formatAED(p.priceFils, locale)}</p>
                </div>
              </button>
            ))}
          </div>
          <p className="border-s-2 border-brass-500 bg-cream-100 px-4 py-3 text-sm text-ink">{ar ? "ملاحظة: يختلف حجم العلبة أو المزهرية أو التغليف حسب عدد الزهور وحجم التنسيق." : "Please note: sizes vary with the number of flowers you choose and how big the arrangement is."}</p>
          <p className="text-xs text-muted">{ar ? "جميع العبوات بلون مونارا الزيتوني المميّز." : "Every option comes in our signature Monàra olive-green packaging."}</p>
        </section>

        {/* 4 · Card */}
        <section className="grid gap-5">
          {stepTitle(4, "Your card", "بطاقتك")}
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-olive-700" checked={includeMeanings} onChange={(e) => setIncludeMeanings(e.target.checked)} />
            {ar ? "أضف بطاقة بمعاني الزهور" : "Include a card with the meaning of each flower"}
          </label>
          <label>
            <span className="label">{ar ? "رسالتك (اختياري)" : "Your message (optional)"}</span>
            <textarea className="field" rows={3} maxLength={250} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={ar ? "اكتب رسالة شخصية…" : "Write a personal message…"} />
          </label>
          <div className={`rounded-xl border border-brass-300/70 bg-[#fffdf8] p-6 shadow-[0_20px_40px_-30px_rgba(85,99,64,.5)] transition ${includeMeanings || message ? "" : "opacity-50"}`}>
            <p className="text-center text-[0.65rem] uppercase tracking-[0.3em] text-brass-600">Monàra</p>
            {message && <p className="mt-4 text-center font-display text-xl italic leading-snug text-plum-700">“{message}”</p>}
            {includeMeanings && (
              <>
                <p className="mt-5 text-center text-[0.7rem] uppercase tracking-[0.18em] text-muted">{ar ? "معاني زهورك" : "The language of your flowers"}</p>
                {cardLines.length ? (
                  <ul className="mt-4 grid gap-3">
                    {cardLines.map((m) => (
                      <li key={m.title} className="border-t border-cream-200 pt-3 first:border-0 first:pt-0">
                        <p className="font-display text-lg text-olive-900">
                          {m.title} — <span className="italic">{m.meaning}</span>
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{m.international}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-center text-sm text-muted">{ar ? "أضف زهورًا لرؤية معانيها." : "Add flowers to see what they mean."}</p>
                )}
              </>
            )}
          </div>
        </section>

        {/* 5 · Send */}
        <section className="grid gap-5">
          {stepTitle(5, "Send to our florist", "أرسلها إلى منسّق الزهور")}
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">{ar ? "الاسم" : "Your name"}</span>
              <input className="field" autoComplete="name" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
            </label>
            <label>
              <span className="label">{ar ? "الجوال (واتساب)" : "Mobile (WhatsApp)"}</span>
              <input className="field" type="tel" dir="ltr" placeholder="+971" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} />
            </label>
            <label>
              <span className="label">{ar ? "تاريخ التوصيل" : "Delivery date"}</span>
              <input className="field" type="date" value={details.date} onChange={(e) => setDetails({ ...details, date: e.target.value })} />
            </label>
            <label>
              <span className="label">{ar ? "الإمارة / المنطقة" : "Emirate / area"}</span>
              <div className="flex gap-2">
                <select className="field !w-auto" value={details.emirate} onChange={(e) => setDetails({ ...details, emirate: e.target.value })}>
                  {["Dubai", "Abu Dhabi", "Sharjah", "Ajman"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <input className="field" value={details.area} onChange={(e) => setDetails({ ...details, area: e.target.value })} placeholder={ar ? "المنطقة" : "Area"} />
              </div>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button className="btn btn-primary" disabled={!ready} onClick={send}>
              {ar ? "أرسل الطلب عبر واتساب" : "Send my bouquet on WhatsApp"}
            </button>
            {!ready && <span className="text-xs text-muted">{ar ? "اختر المناسبة وزهرة واحدة على الأقل وأدخل اسمك ورقمك." : "Choose an occasion, at least one flower, and add your name and number."}</span>}
            {sent && (
              <span className="flex items-center gap-2 text-sm text-olive-800">
                <CheckIcon size={16} /> {ar ? "تم فتح واتساب — اضغط إرسال." : "WhatsApp opened — just press send."}
              </span>
            )}
          </div>
          <p className="text-xs text-muted">{ar ? "يؤكّد منسّق الزهور التوفّر والسعر النهائي والتوصيل عبر واتساب. تخضع الزهور للموسم." : "Our florist confirms availability, the final price and delivery on WhatsApp. Flowers are subject to season; similar blooms may be suggested."}</p>
        </section>
      </div>

      {/* Live preview + estimate */}
      <aside className="order-first lg:order-none" aria-live="polite">
        <div className="no-scrollbar grid gap-4 lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:max-h-[calc(100vh-var(--header-h)-48px)] lg:overflow-y-auto">
        <div className="overflow-hidden rounded-xl border border-cream-300 bg-[radial-gradient(ellipse_at_top,#fffdf8,#efe6d3)]">
          <div className="flex items-center justify-between px-5 pt-4">
            <p className="eyebrow text-brass-600">{ar ? "باقتك" : "Your bouquet"}</p>
            <span className="text-xs text-muted">{ar ? `${stemCount} ساق` : `${stemCount} stem${stemCount === 1 ? "" : "s"}`}</span>
          </div>
          <div className="mx-auto max-w-[260px] px-4 pb-3 lg:max-w-[340px]" dangerouslySetInnerHTML={{ __html: loaded ? preview : "" }} role="img" aria-label={ar ? "معاينة الباقة" : "Preview of your bouquet"} />
        </div>
        <div className="rounded-xl bg-cream-100 p-6">
          <p className="eyebrow text-brass-600">{ar ? "السعر التقديري" : "Estimated price"}</p>
          <p className="mt-2 font-display text-4xl text-olive-800">{formatAED(price.totalFils, locale)}</p>
          <dl className="mt-4 grid gap-1.5 border-t border-cream-300 pt-4 text-sm">
            {stems.map((s) => {
              const f = flowerBySlug(s.flower)!;
              const c = f.colours.find((x) => x.key === s.colour)!;
              return (
                <div key={`${s.flower}-${s.colour}`} className="flex justify-between gap-3">
                  <dt className="text-muted">
                    {s.qty} × {f.colours.length > 1 ? `${c.name} ` : ""}
                    {ar ? f.nameAr : f.name}
                  </dt>
                  <dd>{formatAED(f.priceFils * s.qty, locale)}</dd>
                </div>
              );
            })}
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{ar ? pack.nameAr : pack.name}</dt>
              <dd>{formatAED(pack.priceFils, locale)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">{ar ? "يُضاف التوصيل حسب الموقع. الأسعار تجريبية." : "Delivery added by location. Sample prices."}</p>
        </div>
        </div>
      </aside>
    </div>

      {/* Suggestions */}
      {suggested.length > 0 && (
        <section className="relative mt-20 border-t border-cream-300 pt-14">
          <h2 className="text-3xl">{ar ? "قد يعجبك أيضًا — جاهزة للتوصيل" : "Similar bouquets, ready to send"}</h2>
          <p className="mt-2 text-sm text-muted">{ar ? "من مجموعتنا، الأقرب إلى اختياراتك." : "From our collection — the closest match to what you've chosen."}</p>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4">
            {suggested.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
