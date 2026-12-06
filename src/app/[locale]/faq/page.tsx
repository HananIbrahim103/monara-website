import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { pick } from "@/lib/catalog";
import { Container } from "@/components/ui/Section";
import { Ornament } from "@/components/brand/Wordmark";
import { AskWhatsApp } from "@/components/site/Contact";

export const metadata = { title: "FAQ" };

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("nav");
  const faqs = await db.faq.findMany({ orderBy: [{ group: "asc" }, { sortOrder: "asc" }] });
  const groups = [...new Set(faqs.map((f) => f.group))];
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: pick(f, "question", locale), acceptedAnswer: { "@type": "Answer", text: pick(f, "answer", locale) } })) };
  return (
    <Container className="max-w-3xl py-14 sm:py-20">
      <h1 className="text-center text-5xl">{t("faq")}</h1>
      <Ornament className="mx-auto mt-5 h-3 w-24 text-brass-500" />
      {groups.map((g) => (
        <section key={g} className="mt-12">
          <h2 className="eyebrow mb-4 text-brass-600">{g}</h2>
          <div className="divide-y divide-cream-300 border-y border-cream-300">
            {faqs
              .filter((f) => f.group === g)
              .map((f) => (
                <details key={f.id} className="group py-5">
                  <summary className="flex cursor-pointer list-none justify-between gap-4 font-display text-xl text-olive-800">
                    {pick(f, "question", locale)} <span className="text-brass-600 transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-muted">{pick(f, "answer", locale)}</p>
                </details>
              ))}
          </div>
        </section>
      ))}
      <div className="mt-14 flex justify-center">
        <AskWhatsApp />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </Container>
  );
}
