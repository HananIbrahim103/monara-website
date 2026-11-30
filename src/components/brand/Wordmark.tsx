import { WORDMARK } from "./wordmark-paths";

/** Monarch wordmark as inline vector (inherits `color`). */
export function Wordmark({ className, sub = true, title = "Monarch — Luxury Boutique" }: { className?: string; sub?: boolean; title?: string }) {
  const h = sub ? WORDMARK.height : WORDMARK.height - 60;
  return (
    <svg viewBox={`0 0 ${WORDMARK.width} ${h}`} className={className} role="img" aria-label={title} fill="currentColor">
      <path d={WORDMARK.main} />
      {sub && <path d={WORDMARK.sub} />}
    </svg>
  );
}

/** Fine brass ornament used between sections. */
export function Ornament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 12" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="0.8">
      <path d="M0 6h48M72 6h48" />
      <path d="M60 1.5c-2.5 2.2-2.5 6.8 0 9 2.5-2.2 2.5-6.8 0-9Z" />
      <circle cx="52" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="68" cy="6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
