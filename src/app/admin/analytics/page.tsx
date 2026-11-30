import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { Shell, Stat, Table } from "@/components/admin/Shell";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const user = await requireRole();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [events, bySource, contactClicks, searches, cake, quotes] = await Promise.all([
    db.analyticsEvent.groupBy({ by: ["name"], where: { createdAt: { gte: since } }, _count: true, orderBy: { _count: { name: "desc" } } }),
    db.orderItem.groupBy({ by: ["source"], where: { order: { status: { notIn: ["pending_payment", "cancelled"] }, createdAt: { gte: since } } }, _sum: { unitFils: true, qty: true } }),
    db.$queryRaw<{ channel: string; n: bigint }[]>`SELECT props->>'channel' AS channel, count(*) AS n FROM "AnalyticsEvent" WHERE name = 'contact_click' AND "createdAt" >= ${since} GROUP BY 1 ORDER BY 2 DESC`,
    db.$queryRaw<{ q: string; n: bigint }[]>`SELECT lower(props->>'q') AS q, count(*) AS n FROM "AnalyticsEvent" WHERE name = 'search' AND "createdAt" >= ${since} GROUP BY 1 ORDER BY 2 DESC LIMIT 15`,
    db.cakeEnquiry.groupBy({ by: ["status"], _count: true }),
    db.quote.groupBy({ by: ["status"], _count: true }),
  ]);
  const ev = (n: string) => events.find((e) => e.name === n)?._count ?? 0;
  const funnel = [
    ["Product views", ev("product_view")],
    ["Add to basket", ev("add_to_cart")],
    ["Checkout started", ev("checkout_started")],
    ["Checkout submitted", ev("checkout_submit")],
  ] as const;
  return (
    <Shell user={user} title="Analytics (last 30 days)" actions={<a href="/api/admin/export?type=events" className="btn btn-outline !min-h-9 !py-1.5 text-ink">Export CSV</a>}>
      <p className="mb-6 text-xs text-muted">First-party events (non-essential events only after analytics consent). GA4 receives the same events client- and server-side when configured. A/B hooks: see Experiments in docs/ARCHITECTURE.md.</p>
      <h2 className="mb-3 text-2xl">Purchase funnel</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {funnel.map(([l, v], i) => (
          <Stat key={l} label={l} value={v} hint={i > 0 && funnel[i - 1][1] ? `${Math.round((v / funnel[i - 1][1]) * 100)}% of previous` : undefined} />
        ))}
      </div>
      <h2 className="mb-3 mt-10 text-2xl">Custom cake funnel</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Started" value={ev("cake_enquiry_started")} />
        <Stat label="Image uploaded" value={ev("cake_enquiry_image_uploaded")} />
        <Stat label="Submitted" value={ev("cake_enquiry_submitted")} />
        {cake.map((c) => (
          <Stat key={c.status} label={c.status} value={c._count} />
        ))}
      </div>
      <h2 className="mb-3 mt-10 text-2xl">Corporate quotes</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {quotes.map((q) => (
          <Stat key={q.status} label={q.status} value={q._count} />
        ))}
      </div>
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <div>
          <h2 className="mb-3 text-2xl">Revenue by source</h2>
          <Table head={["Source", "Units", "Item revenue"]}>
            {bySource.map((s) => (
              <tr key={s.source}>
                <td className="px-4 py-2">{s.source}</td>
                <td className="px-4 py-2">{s._sum.qty}</td>
                <td className="px-4 py-2">{formatAED(s._sum.unitFils ?? 0)}</td>
              </tr>
            ))}
          </Table>
        </div>
        <div>
          <h2 className="mb-3 text-2xl">Contact clicks</h2>
          <Table head={["Channel", "Clicks"]}>
            {contactClicks.map((c) => (
              <tr key={c.channel}>
                <td className="px-4 py-2">{c.channel}</td>
                <td className="px-4 py-2">{Number(c.n)}</td>
              </tr>
            ))}
          </Table>
        </div>
        <div>
          <h2 className="mb-3 text-2xl">Top searches</h2>
          <Table head={["Term", "Count"]}>
            {searches.map((s) => (
              <tr key={s.q}>
                <td className="px-4 py-2">{s.q}</td>
                <td className="px-4 py-2">{Number(s.n)}</td>
              </tr>
            ))}
          </Table>
        </div>
      </div>
      <h2 className="mb-3 mt-10 text-2xl">All events</h2>
      <Table head={["Event", "Count"]}>
        {events.map((e) => (
          <tr key={e.name}>
            <td className="px-4 py-2">{e.name}</td>
            <td className="px-4 py-2">{e._count}</td>
          </tr>
        ))}
      </Table>
    </Shell>
  );
}
