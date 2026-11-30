"use client";

import { useEffect, useState, useTransition } from "react";
import { moveImage, setImageStatus, setPrimaryImage } from "@/app/admin/actions";

interface Img {
  id: string;
  url: string | null;
  sourceUrl: string | null;
  status: string;
  score: number | null;
  reason: string | null;
  isPrimary: boolean;
  productId: string;
  productName: string;
  productStatus: string;
  source: string;
  attribution: string | null;
}

/**
 * Keyboard: ←/→ move · A approve · R reject · N needs review · P set primary · Space select
 *           Shift+A / Shift+R bulk approve / reject selected · [ / ] reorder within product
 */
export function ImageReview({ images }: { images: Img[] }) {
  const [focus, setFocus] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const cur = images[focus];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select")) return;
      if (!cur) return;
      const k = e.key.toLowerCase();
      if (e.key === "ArrowRight") setFocus((f) => Math.min(images.length - 1, f + 1));
      else if (e.key === "ArrowLeft") setFocus((f) => Math.max(0, f - 1));
      else if (e.key === " ") {
        e.preventDefault();
        setSel((s) => {
          const n = new Set(s);
          if (n.has(cur.id)) n.delete(cur.id);
          else n.add(cur.id);
          return n;
        });
      } else if (k === "a" && e.shiftKey && sel.size) start(() => setImageStatus([...sel], "approved").then(() => setSel(new Set())));
      else if (k === "r" && e.shiftKey && sel.size) start(() => setImageStatus([...sel], "rejected").then(() => setSel(new Set())));
      else if (k === "a") start(() => setImageStatus([cur.id], "approved"));
      else if (k === "r") start(() => setImageStatus([cur.id], "rejected"));
      else if (k === "n") start(() => setImageStatus([cur.id], "needs_review"));
      else if (k === "p") start(() => setPrimaryImage(cur.id));
      else if (e.key === "[") start(() => moveImage(cur.id, -1));
      else if (e.key === "]") start(() => moveImage(cur.id, 1));
      else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cur, images.length, sel]);

  useEffect(() => {
    document.getElementById(`img-${cur?.id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [cur?.id]);

  if (!images.length) return <p className="text-muted">Nothing here — all caught up.</p>;
  const tone = (s: string) => (s === "approved" ? "bg-olive-700" : s === "rejected" ? "bg-plum-700" : "bg-brass-500");

  return (
    <div className={pending ? "opacity-70" : ""}>
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-cream-100 p-3 text-xs text-muted">
        <span>
          <kbd>←/→</kbd> move · <kbd>A</kbd> approve · <kbd>R</kbd> reject · <kbd>N</kbd> needs review · <kbd>P</kbd> primary · <kbd>Space</kbd> select · <kbd>Shift+A/R</kbd> bulk · <kbd>[ ]</kbd> reorder
        </span>
        {sel.size > 0 && (
          <span className="ms-auto flex gap-2">
            <span>{sel.size} selected</span>
            <button className="rounded-full bg-olive-700 px-3 py-1 text-logo-cream" onClick={() => start(() => setImageStatus([...sel], "approved").then(() => setSel(new Set())))}>
              Approve selected
            </button>
            <button className="rounded-full bg-plum-700 px-3 py-1 text-logo-cream" onClick={() => start(() => setImageStatus([...sel], "rejected").then(() => setSel(new Set())))}>
              Reject selected
            </button>
          </span>
        )}
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {images.map((im, i) => (
          <li
            id={`img-${im.id}`}
            key={im.id}
            onClick={() => setFocus(i)}
            className={`overflow-hidden rounded-2xl border bg-[#fffdf8] transition ${i === focus ? "border-plum-700 ring-2 ring-plum-700" : "border-cream-300"} ${sel.has(im.id) ? "outline outline-2 outline-offset-2 outline-brass-500" : ""}`}
          >
            <div className="relative aspect-square bg-cream-200">
              {im.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={im.url} alt="" className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <a href={im.sourceUrl ?? "#"} target="_blank" rel="noopener noreferrer" className="flex h-full items-center justify-center p-3 text-center text-xs text-muted underline">
                  Rejected at import — not stored. View source (internal).
                </a>
              )}
              <span className={`absolute start-2 top-2 rounded-full px-2 py-0.5 text-[0.65rem] text-logo-cream ${tone(im.status)}`}>{im.status.replace("_", " ")}</span>
              {im.isPrimary && <span className="absolute end-2 top-2 rounded-full bg-cream-50 px-2 py-0.5 text-[0.65rem]">primary</span>}
              <span className="absolute bottom-2 end-2 rounded-full bg-cream-50/90 px-2 py-0.5 text-[0.7rem] font-medium">{im.score ?? "–"}</span>
            </div>
            <div className="p-3 text-xs">
              <a href={`/admin/products/${im.productId}`} className="line-clamp-1 font-medium text-plum-700 hover:underline">
                {im.productName}
              </a>
              <p className="mt-0.5 text-muted">
                {im.source} · product {im.productStatus}
              </p>
              <p className="mt-1 line-clamp-3 text-muted" title={im.reason ?? ""}>
                {im.reason}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                <button className="rounded-full bg-olive-700 px-2.5 py-1 text-logo-cream" onClick={() => start(() => setImageStatus([im.id], "approved"))} disabled={!im.url}>
                  Approve
                </button>
                <button className="rounded-full bg-plum-700 px-2.5 py-1 text-logo-cream" onClick={() => start(() => setImageStatus([im.id], "rejected"))}>
                  Reject
                </button>
                <button className="rounded-full border border-cream-300 px-2.5 py-1" onClick={() => start(() => setPrimaryImage(im.id))} disabled={!im.url}>
                  Primary
                </button>
                <button className="rounded-full border border-cream-300 px-2 py-1" onClick={() => start(() => moveImage(im.id, -1))} aria-label="Move earlier">
                  ↑
                </button>
                <button className="rounded-full border border-cream-300 px-2 py-1" onClick={() => start(() => moveImage(im.id, 1))} aria-label="Move later">
                  ↓
                </button>
                <label className="ms-auto flex items-center gap-1">
                  <input type="checkbox" checked={sel.has(im.id)} onChange={() => setSel((s) => (s.has(im.id) ? new Set([...s].filter((x) => x !== im.id)) : new Set([...s, im.id])))} /> sel
                </label>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
