import { Link } from "@/i18n/navigation";
import { Container } from "./Section";

export interface BannerLink {
  href: string;
  label: string;
  active?: boolean;
}

/**
 * The one page banner used everywhere on the site: slim olive band, title, nothing else.
 * Only cakes, flowers and hampers pass `links` ("Shop ready-made" / "Custom build …").
 */
export function Banner({ title, links }: { title: string; links?: BannerLink[] }) {
  return (
    <section className="velvet-olive on-dark">
      <Container className="py-8 text-center sm:py-10">
        <h1 className="text-[2.4rem] leading-none !text-logo-cream sm:text-5xl">{title}</h1>
        {links && links.length > 0 && (
          <nav className="mt-6 flex flex-wrap justify-center gap-2" aria-label={title}>
            {links.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                aria-current={s.active ? "page" : undefined}
                className={`whitespace-nowrap rounded-full border px-4 py-2 text-[0.78rem] uppercase tracking-[0.12em] transition ${
                  s.active ? "border-logo-cream bg-logo-cream text-olive-900" : "border-logo-cream/30 text-logo-cream hover:border-logo-cream/70"
                }`}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        )}
      </Container>
    </section>
  );
}
