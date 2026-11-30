import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { Container } from "@/components/ui/Section";
import { Ornament } from "@/components/brand/Wordmark";

export const metadata = { title: "About Monarch" };

const COPY = {
  en: {
    eyebrow: "Our story",
    title: "A gifting concierge, not a gift shop.",
    p: [
      "Monarch was created for the moments that matter in business and in life — the client you want to thank properly, the delegation you want to welcome well, the colleague whose milestone deserves more than an email.",
      "From our UAE studio we curate hampers, arrange flowers with our florist partner and commission celebration cakes — finished by hand, branded with care and delivered on time across Dubai, Abu Dhabi, Sharjah and Ajman.",
      "We look after the details buyers worry about: artwork proofs before production, tax invoices for procurement, one-tap contact with a real person, and honest delivery promises based on real cutoffs.",
    ],
    note: "[Placeholder copy — add the founder's story, studio photography and team introductions.]",
    cta: "Speak to our gifting team",
  },
  ar: {
    eyebrow: "قصتنا",
    title: "كونسيرج للهدايا، لا مجرد متجر.",
    p: [
      "وُلدت مونارك للحظات المهمة في العمل والحياة — العميل الذي تريد شكره كما يليق، والوفد الذي تريد الترحيب به، والزميل الذي يستحق إنجازه أكثر من رسالة.",
      "من استوديونا في الإمارات ننتقي السلال، وننسّق الزهور مع شريكنا، ونصنع كيك الاحتفالات — بلمسات يدوية وهوية مدروسة وتوصيل في الموعد إلى دبي وأبوظبي والشارقة وعجمان.",
      "نهتم بالتفاصيل التي تقلق المشترين: نماذج التصميم قبل الإنتاج، والفواتير الضريبية، والتواصل الفوري مع شخص حقيقي، ووعود توصيل صادقة.",
    ],
    note: "[نص مؤقت — أضف قصة المؤسس وصور الاستوديو وتعريف الفريق.]",
    cta: "تحدّث إلى فريق الهدايا",
  },
};

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = COPY[locale === "ar" ? "ar" : "en"];
  const img = await db.productImage.findFirst({ where: { status: "approved", source: "monarch_upload", product: { slug: "velvet-pine-centrepiece" } }, select: { url4x5: true } });
  return (
    <Container className="grid items-center gap-14 py-16 lg:grid-cols-2 lg:py-24">
      <div>
        <p className="eyebrow text-brass-600">{c.eyebrow}</p>
        <h1 className="mt-4 text-5xl leading-tight sm:text-6xl">{c.title}</h1>
        <Ornament className="mt-6 h-3 w-24 text-brass-500" />
        {c.p.map((p) => (
          <p key={p} className="mt-6 text-lg leading-relaxed text-muted">
            {p}
          </p>
        ))}
        <p className="mt-6 text-xs text-brass-600">{c.note}</p>
        <Link href="/contact" className="btn btn-primary mt-10">
          {c.cta}
        </Link>
      </div>
      {img?.url4x5 && (
        <div className="relative aspect-[4/5] overflow-hidden rounded-t-full border border-brass-300/50">
          <Image src={img.url4x5} alt="" fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
        </div>
      )}
    </Container>
  );
}
