import { getLocale, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { BUDGETS, type ListFilters, listProducts } from "@/lib/catalog";
import { parseIntent } from "@/lib/concierge-rules";
import { Container } from "@/components/ui/Section";
import { ProductCard } from "@/components/product/ProductCard";
import { AskWhatsApp } from "@/components/site/Contact";
import { Ornament } from "@/components/brand/Wordmark";

export const metadata = { title: "Gifting concierge" };

export default async function ConciergePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ar = (await getLocale()) === "ar";
  const s = await getSettings();
  const name = s.features.conciergeName;
  const q = ((await searchParams).q ?? "").slice(0, 400);
  const intent = q ? parseIntent(q) : null;

  let products: Awaited<ReturnType<typeof listProducts>> = [];
  if (intent) {
    const budget = intent.budgetMaxFils ? Object.entries(BUDGETS).find(([, b]) => b.max && intent.budgetMaxFils! <= b.max)?.[0] : undefined;
    const base: ListFilters = { collection: intent.collection, occasion: intent.occasion, dietary: intent.dietary, types: intent.types.length ? intent.types : undefined, limit: 6 };
    products = await listProducts({ ...base, budget }, locale);
    if (intent.budgetMaxFils) products = products.filter((p) => p.priceFils <= intent.budgetMaxFils!);
    if (!products.length) products = await listProducts({ types: base.types, limit: 6 }, locale); // widen
    await db.conversationLog.create({ data: { sessionId: "preview", role: "user", content: q, lowConfidence: !products.length, toolCalls: intent as never } }).catch(() => {});
  }

  return (
    <Container className="max-w-5xl py-14 sm:py-20">
      <p className="eyebrow text-center text-brass-600">{ar ? "كونسيرج الهدايا · مساعدة ذكية" : "Gifting concierge · AI assistant preview"}</p>
      <h1 className="mt-4 text-center text-5xl">{ar ? `اسأل ${name}` : `Ask ${name}`}</h1>
      <Ornament className="mx-auto mt-5 h-3 w-24 text-brass-500" />
      <p className="mx-auto mt-5 max-w-xl text-center text-sm text-muted">
        {ar
          ? `${name} مساعدة ذكية تقترح من مخزوننا الفعلي فقط. للأسعار النهائية والطلبات الكبيرة والحساسية — تحدّث إلى مختص.`
          : `${name} is an AI assistant that only suggests items from our live catalogue. For final pricing, large orders, artwork and allergies, a gifting specialist will take over.`}
      </p>
      <form className="mx-auto mt-8 flex max-w-2xl gap-2">
        <input name="q" defaultValue={q} className="field" placeholder={ar ? "مثال: أحتاج 50 سلة بأقل من 250 درهمًا" : "e.g. 50 client appreciation hampers under AED 250 each"} aria-label="Request" />
        <button className="btn btn-plum shrink-0">{ar ? "اسأل" : "Ask"}</button>
      </form>

      {intent && (
        <section className="mt-12" aria-live="polite">
          <div className="rounded-2xl bg-cream-100 p-5 text-sm leading-relaxed">
            <p className="font-display text-lg text-plum-700">{name}</p>
            <p className="mt-1">
              {products.length
                ? ar
                  ? "إليك بعض الاقتراحات من مجموعتنا الحالية:"
                  : `Here are ${products.length} ideas from our current collection${intent.budgetMaxFils ? ` within AED ${intent.budgetMaxFils / 100}` : ""}.`
                : ar
                  ? "لا تتوفر لديّ هذه التفاصيل الآن، لكن مختص الهدايا يستطيع المساعدة."
                  : "I don't have that detail right now, but a gifting specialist can help."}
              {intent.quantity && intent.quantity >= 20 && (ar ? " للطلبات الكبيرة، سيعدّ فريقنا عرض سعر مخصّصًا." : ` For ${intent.quantity} gifts, our corporate desk will prepare a tailored quote with volume pricing.`)}
              {intent.notes.includes("branding") && (ar ? " يمكن إضافة شعارك — سنرسل نموذجًا للاعتماد." : " Branding is available — we'll send a digital proof for approval before production.")}
              {intent.notes.includes("allergy") && (ar ? " بخصوص الحساسية، يرجى التحدث مع فريقنا مباشرة." : " For allergies, please speak with our team directly so we can confirm safely.")}
            </p>
          </div>
          {products.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3">
              {products.map((p) => (
                <div key={p.id}>
                  <ProductCard p={p} sizes="300px" />
                  <p className="mt-2 px-1 text-xs text-olive-800">
                    {ar ? "لماذا أقترحها: " : "Why I recommended this: "}
                    {p.availability === "made_to_order" ? (ar ? "تُصنع حسب الطلب، " : "made to order, ") : ""}
                    {intent.collection ? (ar ? "مناسبة لطلبك" : `in our ${intent.collection.replace(/-/g, " ")} collection`) : ar ? "من الأكثر طلبًا" : "a client favourite"}.
                  </p>
                </div>
              ))}
            </div>
          )}
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            {intent.wantsQuote && (
              <Link href="/corporate/quote" className="btn btn-primary">
                {ar ? "اطلب عرض سعر" : "Start a corporate quote"}
              </Link>
            )}
            {intent.wantsCustomCake && (
              <Link href="/custom-cake" className="btn btn-primary">
                {ar ? "ابدأ طلب كيك مخصّص" : "Start a custom cake enquiry"}
              </Link>
            )}
            <AskWhatsApp label={ar ? "تحدّث إلى مختص الهدايا" : "Talk to a gifting specialist"} />
          </div>
        </section>
      )}
    </Container>
  );
}
