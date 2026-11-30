import type { ReactNode } from "react";
import { Ornament } from "../brand/Wordmark";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10 ${className}`}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "center",
  action,
  dark,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  align?: "center" | "start";
  action?: ReactNode;
  dark?: boolean;
}) {
  const centre = align === "center";
  return (
    <div className={`mb-10 flex flex-col gap-4 sm:mb-14 ${centre ? "items-center text-center" : "items-start sm:flex-row sm:items-end sm:justify-between"}`}>
      <div className={centre ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow && <p className={`eyebrow mb-4 ${dark ? "text-brass-200" : "text-brass-600"}`}>{eyebrow}</p>}
        <h2 className={`text-[2.1rem] leading-[1.08] sm:text-[2.8rem] ${dark ? "!text-logo-cream" : ""}`}>{title}</h2>
        {centre && <Ornament className={`mx-auto mt-5 h-3 w-28 ${dark ? "text-brass-300" : "text-brass-500"}`} />}
        {lead && <p className={`mt-5 text-[1.02rem] leading-relaxed ${dark ? "text-logo-cream/80" : "text-muted"}`}>{lead}</p>}
      </div>
      {action}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-[0.16em] text-muted">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {it.href ? (
              <a href={it.href} className="hover:text-plum-700">
                {it.label}
              </a>
            ) : (
              <span aria-current="page" className="text-ink">
                {it.label}
              </span>
            )}
            {i < items.length - 1 && <span aria-hidden>·</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
