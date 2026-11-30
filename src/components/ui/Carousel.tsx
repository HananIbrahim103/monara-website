"use client";

import { useRef, type ReactNode } from "react";
import { ChevronIcon } from "./Icons";

/** Accessible scroll-snap carousel (native scrolling, swipe, keyboard; buttons on desktop). */
export function Carousel({ children, label, itemClass = "w-[72%] sm:w-[44%] lg:w-[23.5%]" }: { children: ReactNode[]; label: string; itemClass?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.85, behavior: "smooth" });
  };
  return (
    <div className="relative" role="region" aria-roledescription="carousel" aria-label={label}>
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2 sm:-mx-6 sm:gap-6 sm:px-6 lg:mx-0 lg:px-0" tabIndex={0}>
        {children.map((c, i) => (
          <div key={i} className={`shrink-0 snap-start ${itemClass}`} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${children.length}`}>
            {c}
          </div>
        ))}
      </div>
      <div className="mt-6 hidden justify-end gap-2 lg:flex">
        <button onClick={() => scroll(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-cream-300 hover:border-brass-500" aria-label="Previous">
          <ChevronIcon className="rotate-180 rtl:rotate-0" />
        </button>
        <button onClick={() => scroll(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-cream-300 hover:border-brass-500" aria-label="Next">
          <ChevronIcon className="rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}
