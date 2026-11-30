import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { Badge, Shell } from "@/components/admin/Shell";
import { setOrderStatus } from "../../actions";

export const dynamic = "force-dynamic";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole();
  const { id } = await params;
  const o = await db.order.findUnique({
    where: { id },
    include: { items: { include: { recipient: true } }, recipients: { include: { delivery: true } }, events: { orderBy: { createdAt: "desc" } }, payments: true },
  });
  if (!o) notFound();
  const action = setOrderStatus.bind(null, o.id);
  return (
    <Shell user={user} title={`Order ${o.number}`} actions={<a className="btn btn-outline !min-h-9 !py-1.5 text-ink" href={`/api/invoices/${o.id}?kind=tax`}>Tax invoice PDF</a>}>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid gap-6">
          <section className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6 text-sm">
            <p>
              <strong>{o.customerName}</strong> · {o.email} · {o.phone} · {o.audience}
            </p>
            {o.poNumber && <p>PO: {o.poNumber}</p>}
            {o.billing && <p>Billing: {JSON.stringify(o.billing)}</p>}
            <table className="mt-4 w-full">
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id} className="border-b border-cream-200">
                    <td className="py-2">
                      {i.name}
                      {i.variantName && ` — ${i.variantName}`} × {i.qty} {i.source === "june_flowers" && <Badge tone="plum">partner · {i.fulfilmentStatus}</Badge>}
                      {i.personalisation && <span className="block text-xs text-muted">{JSON.stringify(i.personalisation)}</span>}
                    </td>
                    <td className="py-2 text-end">{formatAED(i.unitFils * i.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-end">
              Delivery {formatAED(o.deliveryFils)} · <strong>Total {formatAED(o.totalFils)}</strong> (VAT {formatAED(o.vatFils)})
            </p>
          </section>
          {o.recipients.map((r) => (
            <section key={r.id} className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6 text-sm">
              <p className="font-display text-xl text-plum-700">{r.name}</p>
              <p>
                {r.phone} · {r.building}, {r.street} {r.area}, {r.emirate}
              </p>
              <p>
                {r.deliveryDate.toISOString().slice(0, 10)} · {r.slotLabel} · delivery: <Badge>{r.delivery?.status ?? "—"}</Badge>
              </p>
              {r.instructions && <p className="text-muted">Instructions: {r.instructions}</p>}
              {r.cardMessage && <p className="mt-2 rounded-lg bg-cream-100 p-2 italic">“{r.cardMessage}”</p>}
            </section>
          ))}
        </div>
        <div className="grid content-start gap-6">
          <form action={action} className="grid gap-3 rounded-2xl border border-cream-300 bg-[#fffdf8] p-6 text-sm">
            <p className="font-display text-xl">Update status</p>
            <select name="status" defaultValue={o.status} className="field">
              {["pending_payment", "received", "proof_pending", "approved", "in_production", "packed", "dispatched", "delivered", "issue", "cancelled"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <input name="note" placeholder="Note (shown to customer unless internal)" className="field" />
            <input name="signatureName" placeholder="Received by (proof of delivery)" className="field" />
            <label className="flex items-center gap-2">
              <input type="checkbox" name="internal" /> internal note only
            </label>
            <button className="btn btn-primary">Save</button>
            <p className="text-xs text-muted">Dispatched/delivered notify the customer by email (and WhatsApp if they opted in).</p>
          </form>
          <section className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6 text-sm">
            <p className="font-display text-xl">Timeline</p>
            <ul className="mt-3 grid gap-2">
              {o.events.map((e) => (
                <li key={e.id}>
                  <Badge>{e.status}</Badge> {e.note} <span className="text-xs text-muted">· {e.actor} · {e.createdAt.toISOString().slice(0, 16)}</span>
                  {!e.visibleToCustomer && <span className="text-xs text-muted"> (internal)</span>}
                </li>
              ))}
            </ul>
            <p className="mt-4 font-display text-xl">Payments</p>
            {o.payments.map((p) => (
              <p key={p.id} className="text-xs">
                {p.provider} · {p.status} · {formatAED(p.amountFils)} · {p.providerRef}
              </p>
            ))}
          </section>
        </div>
      </div>
    </Shell>
  );
}
