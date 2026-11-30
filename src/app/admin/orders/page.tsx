import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { Badge, Shell, Table } from "@/components/admin/Shell";

export const dynamic = "force-dynamic";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireRole();
  const { status } = await searchParams;
  const orders = await db.order.findMany({
    where: status ? { status: status as never } : {},
    include: { recipients: true, items: { select: { source: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const statuses = ["", "pending_payment", "received", "proof_pending", "approved", "in_production", "packed", "dispatched", "delivered", "issue", "cancelled"];
  return (
    <Shell user={user} title="Orders">
      <div className="mb-5 flex flex-wrap gap-2 text-xs">
        {statuses.map((s) => (
          <Link key={s} href={s ? `/admin/orders?status=${s}` : "/admin/orders"} className={`rounded-full border px-3 py-1.5 ${status === s || (!status && !s) ? "border-plum-700 bg-plum-700 text-logo-cream" : "border-cream-300"}`}>
            {s || "all"}
          </Link>
        ))}
      </div>
      <Table head={["Order", "Customer", "Total", "Status", "Delivery", "Recipients", "Partner items", "Created"]}>
        {orders.map((o) => (
          <tr key={o.id} className="hover:bg-cream-100/60">
            <td className="px-4 py-2">
              <Link href={`/admin/orders/${o.id}`} className="font-medium text-plum-700 underline">
                {o.number}
              </Link>
            </td>
            <td className="px-4 py-2">
              {o.customerName}
              <span className="block text-xs text-muted">{o.email}</span>
            </td>
            <td className="px-4 py-2">{formatAED(o.totalFils)}</td>
            <td className="px-4 py-2">
              <Badge tone={o.status === "pending_payment" ? "warn" : o.status === "delivered" ? "good" : o.status === "issue" ? "bad" : "neutral"}>{o.status}</Badge>
            </td>
            <td className="px-4 py-2 text-xs">{o.recipients.map((r) => `${r.deliveryDate.toISOString().slice(0, 10)} ${r.slotLabel ?? ""}`).join(", ")}</td>
            <td className="px-4 py-2">{o.recipients.length}</td>
            <td className="px-4 py-2">{o.items.some((i) => i.source === "june_flowers") ? <Badge tone="plum">yes</Badge> : "—"}</td>
            <td className="px-4 py-2 text-xs text-muted">{o.createdAt.toISOString().slice(0, 16).replace("T", " ")}</td>
          </tr>
        ))}
      </Table>
    </Shell>
  );
}
