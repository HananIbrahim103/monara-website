import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { Badge, Shell, Stat } from "@/components/admin/Shell";

export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireRole(["admin", "staff", "cake_maker"]);
  const { denied } = await searchParams;
  const since = new Date(Date.now() - 30 * 86_400_000);
  const s = await getSettings();
  const [paid, pendingOrders, cakeOpen, hamperOpen, quotesNew, leadsNew, review, drafts, lastRun, partner, unackChanges, recentOrders, placeholders] = await Promise.all([
    db.order.aggregate({ where: { status: { notIn: ["pending_payment", "cancelled"] }, createdAt: { gte: since } }, _sum: { totalFils: true }, _count: true }),
    db.order.count({ where: { status: { in: ["received", "proof_pending", "approved", "in_production", "packed"] } } }),
    db.cakeEnquiry.count({ where: { status: { notIn: ["delivered", "cancelled"] } } }),
    db.hamperEnquiry.count({ where: { status: { notIn: ["delivered", "cancelled"] } } }),
    db.quote.count({ where: { status: "new" } }),
    db.lead.count({ where: { status: "new", kind: { not: "newsletter" } } }),
    db.productImage.count({ where: { status: "needs_review" } }),
    db.product.count({ where: { status: "draft" } }),
    db.partnerSyncRun.findFirst({ orderBy: { startedAt: "desc" } }),
    db.partnerSource.findUnique({ where: { key: "june_flowers" } }),
    db.partnerProductChange.count({ where: { acknowledged: false, kind: { not: "created" } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.product.count({ where: { priceIsPlaceholder: true, status: "active" } }),
  ]);

  return (
    <Shell user={user} title="Dashboard">
      {denied && <p className="mb-6 rounded-xl bg-plum-100 p-3 text-sm">You don't have access to that area.</p>}
      {(s.contact.isPlaceholder || s.business.isPlaceholder || !partner?.writtenPermissionConfirmed || placeholders > 0) && (
        <div className="mb-8 rounded-2xl border border-brass-500/40 bg-[#f6e3c4]/50 p-5 text-sm">
          <p className="font-display text-xl text-plum-700">Before go-live</p>
          <ul className="mt-2 grid list-disc gap-1 ps-5">
            {s.contact.isPlaceholder && <li>Contact details are placeholders — <Link className="underline" href="/admin/settings">Settings</Link></li>}
            {s.business.isPlaceholder && <li>Legal name, TRN and bank details are placeholders</li>}
            {!partner?.writtenPermissionConfirmed && <li>June Flowers written permission & image terms not recorded — <Link className="underline" href="/admin/partner">Partner sync</Link></li>}
            {placeholders > 0 && <li>{placeholders} live products still have sample prices</li>}
            <li>Policies are marked for legal review — <Link className="underline" href="/admin/content">Content</Link></li>
          </ul>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Revenue (30 days)" value={formatAED(paid._sum.totalFils ?? 0)} hint={`${paid._count} paid orders`} href="/admin/orders" />
        <Stat label="Orders in progress" value={pendingOrders} href="/admin/orders" />
        <Stat label="Open custom enquiries" value={cakeOpen + hamperOpen} hint={`${cakeOpen} cake · ${hamperOpen} hamper`} href="/admin/enquiries" />
        <Stat label="New corporate quotes" value={quotesNew} href="/admin/quotes" />
        <Stat label="New leads / callbacks" value={leadsNew} href="/admin/leads" />
        <Stat label="Images to review" value={review} href="/admin/images" />
        <Stat label="Products hidden (no image)" value={drafts} href="/admin/products?status=draft" />
        <Stat label="Partner changes to check" value={unackChanges} hint={lastRun ? `Last sync ${lastRun.startedAt.toISOString().slice(0, 16).replace("T", " ")} · ${lastRun.status}` : "Never synced"} href="/admin/partner" />
      </div>
      <h2 className="mb-4 mt-10 text-2xl">Recent orders</h2>
      <div className="grid gap-2">
        {recentOrders.map((o) => (
          <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cream-300 bg-[#fffdf8] px-4 py-3 text-sm hover:border-brass-500">
            <span className="font-medium">{o.number}</span>
            <span>{o.customerName}</span>
            <span>{formatAED(o.totalFils)}</span>
            <Badge tone={o.status === "pending_payment" ? "warn" : o.status === "delivered" ? "good" : "neutral"}>{o.status}</Badge>
            <span className="text-muted">{o.createdAt.toISOString().slice(0, 16).replace("T", " ")}</span>
          </Link>
        ))}
        {!recentOrders.length && <p className="text-sm text-muted">No orders yet.</p>}
      </div>
    </Shell>
  );
}
