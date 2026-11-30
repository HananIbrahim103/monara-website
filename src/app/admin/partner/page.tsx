import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { syncGate } from "@/lib/partner/sync";
import { Badge, Shell, Table } from "@/components/admin/Shell";
import { acknowledgeChanges, addMarkupRule, saveMapping, savePartnerSettings, triggerPartnerSync } from "../actions";

export const dynamic = "force-dynamic";

export default async function PartnerPage({ searchParams }: { searchParams: Promise<{ error?: string; ran?: string }> }) {
  const user = await requireRole(["admin", "staff"]);
  const sp = await searchParams;
  const src = await db.partnerSource.findUniqueOrThrow({ where: { key: "june_flowers" }, include: { markupRules: true } });
  const [runs, changes, mappings, cats, occs, counts] = await Promise.all([
    db.partnerSyncRun.findMany({ where: { sourceId: src.id }, orderBy: { startedAt: "desc" }, take: 10 }),
    db.partnerProductChange.findMany({ where: { run: { sourceId: src.id }, acknowledged: false, kind: { not: "created" } }, include: { product: true }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.partnerCategoryMapping.findMany({ where: { sourceId: src.id }, orderBy: [{ ignore: "asc" }, { partnerCategory: "asc" }] }),
    db.category.findMany({ orderBy: { slug: "asc" } }),
    db.occasion.findMany({ orderBy: { sortOrder: "asc" } }),
    db.product.groupBy({ by: ["status"], where: { partnerSourceId: src.id }, _count: true }),
  ]);
  const gate = syncGate(src);
  const isAdmin = user.role === "admin";

  return (
    <Shell user={user} title="Partner sync · June Flowers">
      {sp.error && <p className="mb-4 rounded-xl bg-plum-100 p-3 text-sm">{sp.error}</p>}
      {sp.ran && <p className="mb-4 rounded-xl bg-olive-100 p-3 text-sm">Sync finished — see the latest run below.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
          <h2 className="text-2xl">Status</h2>
          <p className="mt-2 text-sm">
            {counts.map((c) => (
              <span key={c.status} className="me-3">
                {c.status}: <strong>{c._count}</strong>
              </span>
            ))}
          </p>
          <p className="mt-2 text-sm">
            Production sync: {gate.ok ? <Badge tone="good">allowed</Badge> : <Badge tone="warn">blocked</Badge>} <span className="text-xs text-muted">{!gate.ok && gate.reason}</span>
          </p>
          <p className="mt-2 text-xs text-muted">Scheduled re-sync every 6h via /api/cron/partner-sync (Vercel Cron) or `npm run jobs:work`.</p>
          {isAdmin && (
            <form action={triggerPartnerSync} className="mt-4 flex flex-wrap items-end gap-2">
              <label className="text-sm">
                <span className="label">Limit (blank = full catalogue, detects removals)</span>
                <input name="limit" type="number" className="field !w-40" placeholder="e.g. 20" />
              </label>
              <button className="btn btn-primary">Run sync now</button>
            </form>
          )}
        </section>
        <section className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
          <h2 className="text-2xl">Agreement & fulfilment</h2>
          <form action={savePartnerSettings} className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <label className="flex items-center gap-2 sm:col-span-2">
              <input type="checkbox" name="writtenPermissionConfirmed" defaultChecked={src.writtenPermissionConfirmed} disabled={!isAdmin} /> Written permission & image-use terms received
            </label>
            <label className="sm:col-span-2">
              <span className="label">Terms note</span>
              <textarea name="imageTermsNote" className="field" rows={2} defaultValue={src.imageTermsNote ?? ""} />
            </label>
            <label>
              <span className="label">Adapter</span>
              <select name="adapter" className="field" defaultValue={src.adapter}>
                <option value="woo_store_api">Public Store API (dev fallback)</option>
                <option value="woo_rest">WooCommerce REST (keys from partner)</option>
                <option value="feed">JSON feed</option>
              </select>
            </label>
            <label>
              <span className="label">Default markup %</span>
              <input name="defaultMarkupPct" type="number" step="0.5" className="field" defaultValue={src.defaultMarkupPct} />
            </label>
            <label>
              <span className="label">Partner same-day cutoff</span>
              <input name="cutoffTime" className="field" placeholder="HH:mm" defaultValue={src.cutoffTime ?? ""} />
            </label>
            <label>
              <span className="label">Fulfilment email</span>
              <input name="fulfilmentEmail" className="field" defaultValue={src.fulfilmentEmail ?? ""} />
            </label>
            <label>
              <span className="label">Fulfilment WhatsApp</span>
              <input name="fulfilmentWhatsapp" className="field" defaultValue={src.fulfilmentWhatsapp ?? ""} />
            </label>
            {isAdmin && <button className="btn btn-primary sm:col-span-2 sm:justify-self-start">Save</button>}
          </form>
        </section>
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl">Changes to review ({changes.length})</h2>
          {changes.length > 0 && (
            <form action={acknowledgeChanges}>
              <button className="btn btn-outline !min-h-9 !py-1.5 text-ink">Mark all reviewed</button>
            </form>
          )}
        </div>
        <Table head={["Product", "Change", "Before", "After", "When"]}>
          {changes.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-2">{c.product ? <Link href={`/admin/products/${c.product.id}`} className="underline">{c.product.name}</Link> : "—"}</td>
              <td className="px-4 py-2">
                <Badge tone={c.kind === "removed" ? "bad" : c.kind === "price" ? "warn" : "neutral"}>{c.kind}</Badge>
              </td>
              <td className="px-4 py-2 font-mono text-xs">{JSON.stringify(c.before)}</td>
              <td className="px-4 py-2 font-mono text-xs">{JSON.stringify(c.after)}</td>
              <td className="px-4 py-2 text-xs text-muted">{c.createdAt.toISOString().slice(0, 16)}</td>
            </tr>
          ))}
        </Table>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-2xl">Markup rules</h2>
        <p className="mb-3 text-sm text-muted">Precedence: product rule → category rule → default ({src.defaultMarkupPct}%). Prices round up to the nearest step.</p>
        <Table head={["Scope", "Target", "Markup", "Round to"]}>
          {src.markupRules.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-2">{r.scope}</td>
              <td className="px-4 py-2">{r.scopeId}</td>
              <td className="px-4 py-2">{r.markupPct}%</td>
              <td className="px-4 py-2">{formatAED(r.roundTo)}</td>
            </tr>
          ))}
        </Table>
        {isAdmin && (
          <form action={addMarkupRule} className="mt-3 flex flex-wrap items-end gap-2 text-sm">
            <select name="scope" className="field !w-36">
              <option value="category">category</option>
              <option value="product">product</option>
            </select>
            <input name="scopeId" required className="field !w-52" placeholder="category slug or product id" />
            <input name="markupPct" required type="number" step="0.5" className="field !w-28" placeholder="%" />
            <input name="roundTo" type="number" className="field !w-28" placeholder="500 fils" />
            <button className="btn btn-outline !min-h-10 text-ink">Add rule</button>
          </form>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-2xl">Category mapping</h2>
        <Table head={["Partner category", "Monarch category", "Occasion tag", "Ignore", ""]}>
          {mappings.map((m) => (
            <tr key={m.id}>
              <td className="px-4 py-2">
                {m.partnerName ?? m.partnerCategory} <span className="text-xs text-muted">({m.partnerCategory})</span>
              </td>
              <td className="px-4 py-2" colSpan={4}>
                <form action={saveMapping} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={m.id} />
                  <select name="categoryId" defaultValue={m.categoryId ?? ""} className="field !min-h-9 !w-52 !py-1 !text-sm">
                    <option value="">—</option>
                    {cats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.slug}
                      </option>
                    ))}
                  </select>
                  <select name="occasionSlug" defaultValue={m.occasionSlug ?? ""} className="field !min-h-9 !w-44 !py-1 !text-sm">
                    <option value="">—</option>
                    {occs.map((o) => (
                      <option key={o.id} value={o.slug}>
                        {o.slug}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1 text-xs">
                    <input type="checkbox" name="ignore" defaultChecked={m.ignore} /> ignore
                  </label>
                  {isAdmin && <button className="rounded-full border border-cream-300 px-3 py-1 text-xs">Save</button>}
                </form>
              </td>
            </tr>
          ))}
        </Table>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-2xl">Recent runs</h2>
        <div className="grid gap-3">
          {runs.map((r) => (
            <details key={r.id} className="rounded-xl border border-cream-300 bg-[#fffdf8] p-4 text-sm">
              <summary className="cursor-pointer">
                {r.startedAt.toISOString().slice(0, 16)} · {r.trigger} · <Badge tone={r.status === "success" ? "good" : r.status === "failed" ? "bad" : "warn"}>{r.status}</Badge> · {JSON.stringify(r.stats)}
              </summary>
              <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-xs text-muted">{r.log}</pre>
            </details>
          ))}
        </div>
      </section>
    </Shell>
  );
}
