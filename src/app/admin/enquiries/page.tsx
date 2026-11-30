import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { Badge, Shell, Table } from "@/components/admin/Shell";

export const dynamic = "force-dynamic";

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string; flag?: string }> }) {
  const user = await requireRole(["admin", "staff", "cake_maker"]);
  const sp = await searchParams;
  const maker = user.role === "cake_maker" ? await db.cakeMaker.findUnique({ where: { userId: user.id } }) : null;
  const [cakes, hampers] = await Promise.all([
    db.cakeEnquiry.findMany({
      where: { ...(sp.status ? { status: sp.status } : {}), ...(sp.flag ? { flags: { has: sp.flag } } : {}), ...(maker ? { makerId: maker.id } : {}) },
      include: { maker: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    user.role === "cake_maker" ? Promise.resolve([]) : db.hamperEnquiry.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return (
    <Shell user={user} title="Custom enquiries">
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {["", "enquiry_sent", "maker_replied", "quote_confirmed", "payment_link_sent", "confirmed", "in_production", "delivered"].map((s) => (
          <Link key={s} href={s ? `/admin/enquiries?status=${s}` : "/admin/enquiries"} className={`rounded-full border px-3 py-1.5 ${sp.status === s || (!sp.status && !s) ? "border-plum-700 bg-plum-700 text-logo-cream" : "border-cream-300"}`}>
            {s || "all"}
          </Link>
        ))}
        {["Rush order", "Allergen note", "Corporate", "Custom flavour"].map((f) => (
          <Link key={f} href={`/admin/enquiries?flag=${encodeURIComponent(f)}`} className="rounded-full bg-cream-200 px-3 py-1.5">
            {f}
          </Link>
        ))}
      </div>
      <h2 className="mb-3 text-2xl">Cakes</h2>
      <Table head={["Ref", "Customer", "Date", "Estimate", "Status", "Flags", "Maker"]}>
        {cakes.map((e) => (
          <tr key={e.id}>
            <td className="px-4 py-2">
              <Link href={`/admin/enquiries/${e.id}`} className="font-medium text-plum-700 underline">
                {e.reference}
              </Link>
            </td>
            <td className="px-4 py-2">{e.customerName}</td>
            <td className="px-4 py-2">{e.date?.toISOString().slice(0, 10)}</td>
            <td className="px-4 py-2">{e.estimateMinFils ? `${formatAED(e.estimateMinFils)}–${formatAED(e.estimateMaxFils!)}` : "—"}</td>
            <td className="px-4 py-2">
              <Badge>{e.status}</Badge>
            </td>
            <td className="px-4 py-2">
              {e.flags.map((f) => (
                <Badge key={f} tone="warn">
                  {f}
                </Badge>
              ))}
            </td>
            <td className="px-4 py-2 text-xs">{e.maker?.name}</td>
          </tr>
        ))}
      </Table>
      {hampers.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-2xl">Hampers</h2>
          <Table head={["Ref", "Customer", "Qty", "Budget", "Estimate / unit", "Type", "Quote"]}>
            {hampers.map((h) => (
              <tr key={h.id}>
                <td className="px-4 py-2 font-medium">{h.reference}</td>
                <td className="px-4 py-2">
                  {h.customerName} {h.companyName && <span className="text-xs text-muted">· {h.companyName}</span>}
                </td>
                <td className="px-4 py-2">{h.quantity}</td>
                <td className="px-4 py-2">{h.budgetPerHamperFils ? formatAED(h.budgetPerHamperFils) : "—"}</td>
                <td className="px-4 py-2">{h.estimateMinFils ? `${formatAED(h.estimateMinFils)}–${formatAED(h.estimateMaxFils!)}` : "—"}</td>
                <td className="px-4 py-2">{h.customerType}</td>
                <td className="px-4 py-2">{h.quoteId ? <Link href="/admin/quotes" className="underline">linked</Link> : "—"}</td>
              </tr>
            ))}
          </Table>
        </>
      )}
    </Shell>
  );
}
