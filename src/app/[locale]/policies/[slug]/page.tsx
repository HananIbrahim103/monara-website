import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { db } from "@/lib/db";
import { pick } from "@/lib/catalog";
import { md } from "@/lib/markdown";
import { Container } from "@/components/ui/Section";
import { Ornament } from "@/components/brand/Wordmark";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const p = await db.policy.findUnique({ where: { slug } });
  return p ? { title: pick(p, "title", locale) } : {};
}

export default async function PolicyPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [p, all] = await Promise.all([db.policy.findUnique({ where: { slug } }), db.policy.findMany({ orderBy: { slug: "asc" }, select: { slug: true, title: true, titleAr: true } })]);
  if (!p) notFound();
  const t = await getTranslations("nav");
  return (
    <Container className="grid gap-12 py-14 lg:grid-cols-[240px_1fr] lg:py-20">
      <nav aria-label={t("policies")} className="text-sm">
        <p className="eyebrow mb-4 text-brass-600">{t("policies")}</p>
        <ul className="grid gap-2">
          {all.map((x) => (
            <li key={x.slug}>
              <Link href={`/policies/${x.slug}`} aria-current={x.slug === slug ? "page" : undefined} className={x.slug === slug ? "text-olive-800 underline underline-offset-4" : "text-muted hover:text-olive-800"}>
                {pick(x, "title", locale)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="max-w-2xl">
        <h1 className="text-5xl">{pick(p, "title", locale)}</h1>
        <Ornament className="mt-5 h-3 w-24 text-brass-500" />
        <div className="prose-monarch mt-8" dangerouslySetInnerHTML={{ __html: md(pick(p, "body", locale)) }} />
        <p className="mt-10 text-xs text-muted">Last updated {p.updatedAt.toISOString().slice(0, 10)}</p>
      </article>
    </Container>
  );
}
