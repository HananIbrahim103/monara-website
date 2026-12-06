"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Thin plum progress bar across the top of the window while a page is loading.
 * Starts on any internal link click / back-forward navigation and finishes when the URL changes.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [width, setWidth] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = () => {
    if (timer.current) clearInterval(timer.current);
    setState("loading");
    setWidth(8);
    // Ease towards 90% — never "finishes" until the new page is actually here
    timer.current = setInterval(() => setWidth((w) => (w < 90 ? w + (90 - w) * 0.08 : w)), 180);
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      start();
    };
    const onPop = () => start();
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  // URL changed → page arrived
  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    setWidth(100);
    setState((s) => (s === "loading" ? "done" : s));
    const id = setTimeout(() => {
      setState("idle");
      setWidth(0);
    }, 450);
    return () => clearTimeout(id);
  }, [pathname, search]);

  if (state === "idle") return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[200] h-[3px]" role="progressbar" aria-label="Loading page" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(width)}>
      <div
        className={`h-full bg-gradient-to-r from-plum-600 via-plum-500 to-brass-300 shadow-[0_0_10px_rgba(140,138,69,.7)] transition-[width,opacity] ease-out ${state === "done" ? "opacity-0 duration-500" : "opacity-100 duration-200"}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}
