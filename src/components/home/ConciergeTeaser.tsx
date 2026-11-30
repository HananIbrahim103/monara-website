import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Container } from "../ui/Section";
import { AskWhatsApp } from "../site/Contact";

const PROMPTS_EN = [
  "I need 50 client appreciation hampers under AED 250 each.",
  "Find a luxury welcome gift for international delegates.",
  "Suggest a VIP gift for a visiting executive.",
  "Show me alcohol-free corporate hampers.",
  "I want a custom cake with a gold and plum theme for 20 people.",
  "Pair a birthday cake with flowers and a personalised card.",
];
const PROMPTS_AR = [
  "أحتاج 50 سلة لتقدير العملاء بأقل من 250 درهمًا للسلة.",
  "اقترح هدية ترحيب فاخرة لوفد دولي.",
  "اقترح هدية لكبار الضيوف لمدير تنفيذي زائر.",
  "اعرض لي سلال شركات خالية من الكحول.",
  "أريد كيكًا مخصّصًا بألوان الذهبي والبرقوقي لعشرين شخصًا.",
  "نسّق كيك عيد ميلاد مع زهور وبطاقة مخصّصة.",
];

/** Homepage teaser for the gifting concierge (full AI concierge ships in Phase 3). */
export async function ConciergeTeaser({ name }: { name: string }) {
  const t = await getTranslations("home");
  const locale = await getLocale();
  const prompts = locale === "ar" ? PROMPTS_AR : PROMPTS_EN;
  return (
    <section className="paper border-y border-cream-200 py-20 sm:py-24">
      <Container className="grid items-center gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="eyebrow text-brass-600">{t("conciergeEyebrow")}</p>
          <h2 className="mt-4 text-[2.3rem] leading-tight sm:text-5xl">{t("conciergeTitle")}</h2>
          <p className="mt-5 max-w-lg leading-relaxed text-muted">{t("conciergeText", { name })}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/concierge" className="btn btn-plum">
              {t("conciergeCta", { name })}
            </Link>
            <AskWhatsApp label={t("conciergeHuman")} />
          </div>
        </div>
        <ul className="flex flex-wrap gap-3" aria-label="Example requests">
          {prompts.map((p) => (
            <li key={p}>
              <Link
                href={`/concierge?q=${encodeURIComponent(p)}`}
                className="inline-block rounded-full border border-cream-300 bg-[#fffdf8] px-4 py-2.5 text-sm text-ink transition hover:border-brass-500 hover:text-plum-700"
              >
                “{p}”
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
