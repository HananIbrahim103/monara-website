import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { Container } from "@/components/ui/Section";
import { Ornament } from "@/components/brand/Wordmark";

export const metadata = { title: "Account", robots: { index: false } };

async function findOrder(fd: FormData) {
  "use server";
  const number = String(fd.get("number") ?? "").trim().toUpperCase();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const locale = String(fd.get("locale") ?? "en");
  const o = number && email ? await db.order.findFirst({ where: { number, email: { equals: email, mode: "insensitive" } } }) : null;
  redirect(o ? `${locale === "ar" ? "/ar" : ""}/order/${o.publicToken}` : `${locale === "ar" ? "/ar" : ""}/account?notfound=1`);
}

export default async function AccountPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ notfound?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  const { notfound } = await searchParams;
  return (
    <Container className="grid max-w-4xl gap-10 py-14 sm:py-20 md:grid-cols-2">
      <section className="rounded-[22px] border border-cream-300 bg-[#fffdf8] p-8">
        <h1 className="text-4xl">{t("trackTitle")}</h1>
        <Ornament className="mt-4 h-3 w-20 text-brass-500" />
        <p className="mt-4 text-sm text-muted">{t("trackText")}</p>
        <form action={findOrder} className="mt-6 grid gap-4">
          <input type="hidden" name="locale" value={locale} />
          <label>
            <span className="label">{t("orderNumber")}</span>
            <input name="number" required className="field" placeholder="MN-26…" dir="ltr" />
          </label>
          <label>
            <span className="label">Email</span>
            <input name="email" type="email" required className="field" dir="ltr" />
          </label>
          {notfound && <p className="text-sm text-[#9b2c2c]">{locale === "ar" ? "لم نعثر على الطلب." : "We couldn't find that order."}</p>}
          <button className="btn btn-primary">{t("find")}</button>
        </form>
      </section>
      <section className="rounded-[22px] bg-cream-100 p-8">
        <h2 className="text-4xl">{t("signIn")}</h2>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          {locale === "ar"
            ? "حسابات العملاء والشركات (سجل الطلبات، العناوين المحفوظة، قوائم المستلمين، الفواتير) قادمة في المرحلة الثانية."
            : "Customer & corporate accounts — order history, saved addresses, recipient lists, invoices and reorder — arrive in Phase 2. Guest checkout is always available."}
        </p>
        <button className="btn btn-outline mt-6 text-ink" disabled>
          {t("magicLink")}
        </button>
      </section>
    </Container>
  );
}
