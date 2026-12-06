import Image from "next/image";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { siteUrl, waLink } from "@/lib/contact";
import { Container } from "@/components/ui/Section";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { CAKE_STATUSES, CAKE_STATUS_LABELS as LABELS } from "@/lib/enquiry-status";

export const metadata = { title: "Your cake enquiry", robots: { index: false } };
export const dynamic = "force-dynamic";


export default async function CakeEnquiryConfirmation({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const ar = locale === "ar";
  const e = await db.cakeEnquiry.findUnique({ where: { publicToken: token }, include: { maker: true, notes: { where: { author: "system" }, take: 1, orderBy: { createdAt: "asc" } } } });
  if (!e) notFound();
  const s = await getSettings();
  const cardUrl = e.notes[0]?.body.replace(/^Card: /, "");
  const wa = await db.whatsAppMessage.findFirst({ where: { refType: "CakeEnquiry", refId: e.id }, orderBy: { createdAt: "desc" } });
  const idx = CAKE_STATUSES.indexOf(e.status as (typeof CAKE_STATUSES)[number]);
  const makerNumber = e.maker?.whatsapp ?? s.contact.whatsapp;

  return (
    <Container className="grid gap-12 py-14 lg:grid-cols-[1fr_1.1fr] lg:py-20">
      <div>
        <p className="eyebrow text-brass-600">{e.reference}</p>
        <h1 className="mt-3 text-5xl leading-tight">{ar ? "وصل طلبك إلى صانع الكيك" : "Your enquiry is with our cake maker"}</h1>
        <p className="mt-5 leading-relaxed text-muted">
          {ar
            ? "سيؤكّد صانع الكيك عبر واتساب خلال يومين إمكانية تنفيذ الكيك كما وصفته، مع التصميم والسعر النهائي والموعد. لا يتم تحصيل أي مبلغ قبل موافقتك."
            : "Our baker will confirm on WhatsApp within 2 days whether your cake can be made as described, along with the final design, price and date. Nothing is charged until you approve."}
        </p>
        {e.estimateMinFils && (
          <div className="mt-6">
            <p className="font-display text-3xl text-olive-800">
              {ar ? "من" : "From"} {formatAED(e.estimateMinFils, locale)} <span className="text-sm text-muted">{ar ? "(السعر المبدئي)" : "(starting price)"}</span>
            </p>
            <p className="mt-1 text-xs text-muted">{ar ? "تُضاف رسوم التصميم وأي متطلبات إضافية والتوصيل، ويؤكّدها صانع الكيك." : "Design, any additional requirements and delivery are added on top and confirmed by our baker."}</p>
          </div>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={waLink(makerNumber, `${ar ? `مرحبًا، أرسلت طلب الكيك ${e.reference}.` : `Hello Monàra cake studio, I've just sent cake enquiry ${e.reference}.`}${cardUrl ? `\n${cardUrl.startsWith("http") ? cardUrl : `${siteUrl()}${cardUrl}`}` : ""}`)} target="_blank" rel="noopener" className="btn btn-primary">
            <WhatsAppIcon size={18} /> {ar ? "أرسل البطاقة إلى صانع الكيك" : "Send card to our baker on WhatsApp"}
          </a>
          <Link href="/custom-cake" className="btn btn-outline text-ink">
            {ar ? "تعديل الطلب" : "Edit enquiry"}
          </Link>
          <button className="btn btn-outline text-muted" disabled title="Accounts arrive in Phase 2">
            {ar ? "احفظ في حسابي" : "Save to account"}
          </button>
        </div>
        {wa && wa.status !== "sent" && wa.status !== "delivered" && (
          <p className="mt-4 rounded-xl bg-cream-100 p-3 text-xs text-muted">
            {ar ? "أرسلنا بطاقتك بالبريد إلى فريقنا أيضًا. يمكنك متابعة المحادثة مباشرة عبر الزر أعلاه." : "We've also emailed your card to our team. You can start the conversation right away with the button above."}
          </p>
        )}

        <h2 className="mt-12 font-display text-2xl">{ar ? "حالة الطلب" : "Status"}</h2>
        <ol className="mt-4 grid gap-0">
          {CAKE_STATUSES.map((st, k) => (
            <li key={st} className="flex gap-4">
              <div className="flex flex-col items-center">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs ${k <= idx ? "border-olive-700 bg-olive-700 text-logo-cream" : "border-cream-300 text-muted"}`}>{k <= idx ? <CheckIcon size={14} /> : k + 1}</span>
                {k < CAKE_STATUSES.length - 1 && <span className={`h-6 w-px ${k < idx ? "bg-olive-700" : "bg-cream-300"}`} />}
              </div>
              <p className={`pt-0.5 text-sm ${k <= idx ? "text-ink" : "text-muted"}`}>{LABELS[st][ar ? 1 : 0]}</p>
            </li>
          ))}
        </ol>
        {e.paymentLink && (
          <a href={e.paymentLink} className="btn btn-primary mt-6">
            {ar ? "ادفع العربون" : "Pay deposit"} {e.finalPriceFils ? `· ${formatAED(e.finalPriceFils, locale)}` : ""}
          </a>
        )}
      </div>
      {cardUrl && (
        <figure>
          <div className="relative overflow-hidden rounded-xl border border-cream-300 shadow-[0_30px_60px_-40px_rgba(85,99,64,.6)]">
            <Image src={cardUrl} alt={`Cake enquiry card ${e.reference}`} width={1080} height={1600} className="h-auto w-full" />
          </div>
          <figcaption className="mt-3 flex justify-between text-xs text-muted">
            <span>{ar ? "بطاقة طلب الكيك" : "Your Cake Enquiry Card"}</span>
            <a href={cardUrl} download className="underline underline-offset-4">
              {ar ? "تنزيل" : "Download"}
            </a>
          </figcaption>
        </figure>
      )}
    </Container>
  );
}
