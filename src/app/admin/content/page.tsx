import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Shell } from "@/components/admin/Shell";
import { saveBanner, savePolicy, toggleTestimonial } from "../actions";

export const dynamic = "force-dynamic";

const d = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : "");

export default async function ContentAdmin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireRole();
  const { error } = await searchParams;
  const [banners, testimonials, policies] = await Promise.all([db.banner.findMany({ orderBy: { startsAt: "asc" } }), db.testimonial.findMany({ orderBy: { sortOrder: "asc" } }), db.policy.findMany({ orderBy: { slug: "asc" } })]);
  return (
    <Shell user={user} title="Content">
      {error && <p className="mb-4 rounded-xl bg-plum-100 p-3 text-sm">{error}</p>}
      <h2 className="mb-3 text-2xl">Seasonal banners (scheduled)</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {banners.map((b) => (
          <form key={b.id} action={saveBanner.bind(null, b.id)} className="grid gap-2 rounded-2xl border border-cream-300 bg-[#fffdf8] p-5 text-sm">
            <input name="title" defaultValue={b.title} className="field" />
            <input name="subtitle" defaultValue={b.subtitle ?? ""} className="field" />
            <input name="ctaHref" defaultValue={b.ctaHref ?? ""} className="field" />
            <div className="flex gap-2">
              <input name="startsAt" type="date" defaultValue={d(b.startsAt)} className="field" />
              <input name="endsAt" type="date" defaultValue={d(b.endsAt)} className="field" />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="active" defaultChecked={b.active} /> active
            </label>
            <button className="btn btn-outline !min-h-9 justify-self-start text-ink">Save</button>
          </form>
        ))}
      </div>

      <h2 className="mb-3 mt-10 text-2xl">Testimonials (real, consented only)</h2>
      <div className="grid gap-2">
        {testimonials.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-4 rounded-xl border border-cream-300 bg-[#fffdf8] p-4 text-sm">
            <span>
              {t.isPlaceholder && <Badge tone="warn">placeholder</Badge>} “{t.quote}” — {t.author}
            </span>
            <form action={toggleTestimonial.bind(null, t.id)}>
              <button className="rounded-full border border-cream-300 px-3 py-1 text-xs">{t.approved ? "Unpublish" : "Approve"}</button>
            </form>
          </div>
        ))}
      </div>

      <h2 className="mb-3 mt-10 text-2xl">Policies</h2>
      <div className="grid gap-3">
        {policies.map((p) => (
          <details key={p.id} className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-5">
            <summary className="cursor-pointer font-display text-xl">
              {p.title} {p.needsLegalReview && <Badge tone="warn">needs legal review</Badge>}
            </summary>
            <form action={savePolicy.bind(null, p.id)} className="mt-4 grid gap-3 text-sm lg:grid-cols-2">
              <textarea name="body" defaultValue={p.body} rows={12} className="field font-mono !text-xs" />
              <textarea name="bodyAr" defaultValue={p.bodyAr ?? ""} rows={12} dir="rtl" className="field !text-sm" />
              <label className="flex items-center gap-2">
                <input type="checkbox" name="needsLegalReview" defaultChecked={p.needsLegalReview} /> needs legal review
              </label>
              <button className="btn btn-primary justify-self-start">Save</button>
            </form>
          </details>
        ))}
      </div>
    </Shell>
  );
}
