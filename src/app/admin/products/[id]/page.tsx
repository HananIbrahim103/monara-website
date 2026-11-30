import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Shell } from "@/components/admin/Shell";
import { updateProduct } from "../../actions";

export const dynamic = "force-dynamic";

export default async function ProductEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const user = await requireRole();
  const { id } = await params;
  const { saved } = await searchParams;
  const p = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, categories: { include: { category: true } }, partnerSource: true } });
  if (!p) notFound();
  const action = updateProduct.bind(null, p.id);
  const F = ({ label, name, value, type = "text", step }: { label: string; name: string; value?: string | number | null; type?: string; step?: string }) => (
    <label>
      <span className="label">{label}</span>
      <input name={name} type={type} step={step} defaultValue={value ?? ""} className="field" />
    </label>
  );
  const C = ({ label, name, checked }: { label: string; name: string; checked: boolean }) => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={checked} /> {label}
    </label>
  );
  return (
    <Shell user={user} title={p.name} actions={<Link href={`/product/${p.slug}`} className="btn btn-outline !min-h-9 !py-1.5 text-ink">View on site</Link>}>
      {saved && <p className="mb-4 rounded-xl bg-olive-100 p-3 text-sm">Saved.</p>}
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        {p.source === "june_flowers" && (
          <>
            <Badge tone="plum">Partner · {p.partnerSource?.name}</Badge>
            <a href={p.partnerUrl ?? "#"} target="_blank" rel="noopener noreferrer" className="underline">
              partner page
            </a>
            <span className="text-muted">last synced {p.partnerLastSyncedAt?.toISOString().slice(0, 16)}</span>
          </>
        )}
        {p.isSample && <Badge tone="warn">Sample product</Badge>}
        {p.categories.map((c) => (
          <Badge key={c.categoryId}>{c.category.slug}</Badge>
        ))}
      </div>
      <form action={action} className="grid gap-5 rounded-2xl border border-cream-300 bg-[#fffdf8] p-6 md:grid-cols-2">
        <F label="Name (EN)" name="name" value={p.name} />
        <F label="Name (AR)" name="nameAr" value={p.nameAr} />
        <label className="md:col-span-1">
          <span className="label">Short description (EN)</span>
          <textarea name="shortDescription" defaultValue={p.shortDescription ?? ""} rows={3} className="field" />
        </label>
        <label>
          <span className="label">Short description (AR)</span>
          <textarea name="shortDescriptionAr" defaultValue={p.shortDescriptionAr ?? ""} rows={3} className="field" dir="rtl" />
        </label>
        <F label="Price (AED, VAT incl.)" name="priceAed" type="number" step="0.01" value={p.priceFils / 100} />
        <div className="flex items-end">
          <C label="Price is a placeholder (shows 'sample price')" name="priceIsPlaceholder" checked={p.priceIsPlaceholder} />
        </div>
        <label>
          <span className="label">Status</span>
          <select name="status" defaultValue={p.status} className="field">
            {["active", "draft", "hidden", "archived"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-muted">Can only be active with ≥1 approved image.</span>
        </label>
        <label>
          <span className="label">Availability</span>
          <select name="availability" defaultValue={p.availability} className="field">
            {["in_stock", "made_to_order", "limited", "unavailable"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <F label="Stock qty (limited only — drives honest low-stock)" name="stockQty" type="number" value={p.stockQty} />
        <F label="Lead time (hours)" name="leadTimeHours" type="number" value={p.leadTimeHours} />
        <F label="Corporate minimum qty" name="minCorporateQty" type="number" value={p.minCorporateQty} />
        <label>
          <span className="label">Audience</span>
          <select name="audience" defaultValue={p.audience} className="field">
            {["both", "corporate", "personal"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <F label="Allergens" name="allergens" value={p.allergens} />
        <label>
          <span className="label">Halal status</span>
          <select name="halal" defaultValue={p.halal ?? ""} className="field">
            <option value="">— not stated —</option>
            <option value="halal">Halal (certified/confirmed)</option>
            <option value="confirm">To confirm</option>
            <option value="contains_non_halal">Contains non-halal</option>
          </select>
        </label>
        <F label="SEO title" name="seoTitle" value={p.seoTitle} />
        <F label="SEO description" name="seoDescription" value={p.seoDescription} />
        <div className="flex flex-wrap gap-5 md:col-span-2">
          <C label="Same-day eligible" name="sameDayEligible" checked={p.sameDayEligible} />
          <C label="Featured" name="featured" checked={p.featured} />
          <C label="Best seller" name="bestSeller" checked={p.bestSeller} />
          <C label="New arrival" name="newArrival" checked={p.newArrival} />
        </div>
        <button className="btn btn-primary md:col-span-2 md:justify-self-start">Save product</button>
      </form>
      <h2 className="mb-3 mt-10 text-2xl">
        Images{" "}
        <Link href={`/admin/images?status=all&product=${p.id}`} className="text-sm text-plum-700 underline">
          open in Image Review
        </Link>
      </h2>
      <div className="flex flex-wrap gap-3">
        {p.images.map((i) => (
          <div key={i.id} className="w-32 text-xs">
            {i.url1x1 ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={i.url1x1} alt="" className="h-32 w-32 rounded-lg object-cover" />
            ) : (
              <div className="flex h-32 w-32 items-center justify-center rounded-lg bg-cream-200 text-muted">not stored</div>
            )}
            <Badge tone={i.status === "approved" ? "good" : i.status === "rejected" ? "bad" : "warn"}>{i.status}</Badge> {i.isPrimary && "★"}
            {i.attribution && <p className="mt-1 line-clamp-2 text-muted">{i.attribution}</p>}
          </div>
        ))}
      </div>
    </Shell>
  );
}
