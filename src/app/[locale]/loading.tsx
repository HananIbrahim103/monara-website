/** Shown instantly while the next page is fetched — a clear, branded "loading" state. */
export default function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 py-24" role="status" aria-live="polite">
      <div className="relative h-16 w-16">
        <span className="absolute inset-0 rounded-full border-2 border-cream-300" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-plum-600 border-r-plum-600" style={{ animationDuration: "0.9s" }} />
        <span className="absolute inset-[22%] animate-pulse rounded-full bg-olive-700/15" />
      </div>
      <p className="font-display text-2xl text-olive-800">Loading…</p>
      <span className="sr-only">Loading page</span>
    </div>
  );
}
