"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronIcon, CloseIcon } from "../ui/Icons";
import { track } from "../site/SiteProvider";

export interface GalleryImage {
  url: string;
  alt: string;
  attribution?: string | null;
  isPlaceholder?: boolean;
}

/** Product gallery: 4:5 stage, thumbnails, swipe, keyboard, full-screen lightbox with zoom. */
export function Gallery({ images, name, productId, square = false }: { images: GalleryImage[]; name: string; productId: string; square?: boolean }) {
  const t = useTranslations("product");
  const [i, setI] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [zoom, setZoom] = useState(false);
  const touch = useRef<number | null>(null);
  const n = images.length;
  const go = useCallback(
    (d: number) => {
      setZoom(false);
      setI((x) => (x + d + n) % n);
    },
    [n],
  );

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      const rtl = document.dir === "rtl";
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox, go]);

  if (!n) return <div className="paper aspect-[4/5] rounded-xl" />;
  const cur = images[i];
  const onTouchStart = (e: React.TouchEvent) => (touch.current = e.touches[0].clientX);
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    const rtl = document.dir === "rtl";
    if (Math.abs(dx) > 40) go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
    touch.current = null;
  };

  return (
    <div className="lg:sticky lg:top-[calc(var(--header-h)+24px)]" aria-label={t("gallery")}>
      <div className="flex flex-col-reverse gap-4 lg:flex-row">
        {n > 1 && (
          <ul className="no-scrollbar flex gap-3 overflow-x-auto lg:max-h-[640px] lg:flex-col lg:overflow-y-auto">
            {images.map((im, k) => (
              <li key={im.url} className="shrink-0">
                <button
                  onClick={() => setI(k)}
                  className={`relative block ${square ? "aspect-square" : "aspect-[4/5]"} w-16 overflow-hidden rounded-lg ring-1 transition lg:w-20 ${k === i ? "ring-2 ring-olive-800" : "opacity-70 ring-cream-300 hover:opacity-100"}`}
                  aria-label={t("zoom", { n: k + 1, total: n })}
                  aria-current={k === i}
                >
                  <Image src={im.url} alt="" fill sizes="80px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="relative flex-1">
          <button
            className={`zoom-img relative block ${square ? "aspect-square" : "aspect-[4/5]"} w-full cursor-zoom-in overflow-hidden rounded-xl bg-cream-100`}
            onClick={() => {
              setLightbox(true);
              track("gallery_open", { productId, index: i });
            }}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            aria-label={t("zoom", { n: i + 1, total: n })}
          >
            <Image src={cur.url} alt={cur.alt || name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </button>
          {n > 1 && (
            <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
              <button className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-cream-50/85 shadow" onClick={() => go(-1)} aria-label={t("previous")}>
                <ChevronIcon className="rotate-180 rtl:rotate-0" size={18} />
              </button>
              <button className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-cream-50/85 shadow" onClick={() => go(1)} aria-label={t("next")}>
                <ChevronIcon className="rtl:rotate-180" size={18} />
              </button>
            </div>
          )}
          {cur.attribution && (
            <p className="mt-2 text-[0.68rem] text-muted">
              {cur.isPlaceholder ? `${t("demoImage")} · ` : ""}
              {t("photoCredit")}: {cur.attribution}
            </p>
          )}
        </div>
      </div>

      {lightbox && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-olive-900/95" role="dialog" aria-modal="true" aria-label={name} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <button className="absolute end-4 top-4 rounded-full p-3 text-logo-cream hover:bg-white/10" onClick={() => setLightbox(false)} aria-label={t("closeGallery")} autoFocus>
            <CloseIcon />
          </button>
          <div
            className={`relative h-[86vh] w-[min(92vw,calc(86vh*0.8))] overflow-hidden ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
            onClick={() => setZoom((z) => !z)}
            onMouseMove={(e) => {
              if (!zoom) return;
              const r = e.currentTarget.getBoundingClientRect();
              const img = e.currentTarget.querySelector("img");
              if (img) img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
            }}
          >
            <Image src={cur.url} alt={cur.alt || name} fill sizes="92vw" className={`object-contain transition-transform duration-500 ${zoom ? "scale-[2]" : ""}`} />
          </div>
          {n > 1 && (
            <>
              <button className="absolute start-3 top-1/2 -translate-y-1/2 rounded-full p-3 text-logo-cream hover:bg-white/10" onClick={() => go(-1)} aria-label={t("previous")}>
                <ChevronIcon className="rotate-180 rtl:rotate-0" />
              </button>
              <button className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-3 text-logo-cream hover:bg-white/10" onClick={() => go(1)} aria-label={t("next")}>
                <ChevronIcon className="rtl:rotate-180" />
              </button>
              <p className="absolute bottom-5 text-xs tracking-[0.3em] text-logo-cream/70">
                {i + 1} / {n}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
