"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Slow, tasteful fade/slide-in on scroll.
 * Progressive enhancement: content is fully visible without JS; the hidden state is
 * applied only once JS is running (html.js) and never under prefers-reduced-motion.
 */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    document.documentElement.classList.add("js");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal-on-scroll ${className}`} style={{ transitionDelay: `${delay}s` }}>
      {children}
    </div>
  );
}
