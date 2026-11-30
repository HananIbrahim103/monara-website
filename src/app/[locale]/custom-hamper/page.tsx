import { setRequestLocale } from "next-intl/server";
import { Container } from "@/components/ui/Section";
import { Ornament } from "@/components/brand/Wordmark";
import { HamperEnquiryForm } from "@/components/custom/HamperEnquiryForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return locale === "ar" ? { title: "سلة هدايا مخصّصة" } : { title: "Custom Hampers UAE — Bespoke & Branded", description: "Build a bespoke hamper for one recipient or hundreds — your contents, colours and logo." };
}

export default async function CustomHamperPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ar = locale === "ar";
  return (
    <>
      <section className="velvet-olive on-dark">
        <Container className="py-16 text-center sm:py-20">
          <p className="eyebrow text-brass-200">{ar ? "طلب مخصّص" : "Custom order"}</p>
          <h1 className="mt-4 text-5xl !text-logo-cream sm:text-6xl">{ar ? "صمّم سلّتك" : "Build a bespoke hamper"}</h1>
          <Ornament className="mx-auto mt-5 h-3 w-28 text-brass-300" />
          <p className="mx-auto mt-5 max-w-xl text-logo-cream/85">{ar ? "لمستلم واحد أو لخمسمئة — بألوانك وشعارك." : "For one recipient or five hundred — your contents, your colours, your logo."}</p>
        </Container>
      </section>
      <Container className="py-12 sm:py-16">
        <HamperEnquiryForm />
      </Container>
    </>
  );
}
