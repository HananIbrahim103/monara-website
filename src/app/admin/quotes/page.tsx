import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { storage } from "@/lib/storage";
import { Badge, Shell, Table } from "@/components/admin/Shell";
import { setQuoteStatus } from "../actions";

export const dynamic = "force-dynamic";

export default async function QuotesPage() {
  const user = await requireRole();
  const quotes = await db.quote.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <Shell user={user} title="Corporate quotes">
      <Table head={["Ref", "Company", "Contact", "Qty · budget", "Occasion · date", "Branding", "Source", "Status"]}>
        {quotes.map((q) => (
          <tr key={q.id} className="align-top">
            <td className="px-4 py-3 font-medium">{q.reference}</td>
            <td className="px-4 py-3">{q.companyName}</td>
            <td className="px-4 py-3 text-xs">
              {q.contactName}
              {q.role && `, ${q.role}`}
              <br />
              {q.email}
              <br />
              {q.phone}
            </td>
            <td className="px-4 py-3">
              {q.quantity ?? "—"} · {q.budgetPerGift ?? "—"}
            </td>
            <td className="px-4 py-3 text-xs">
              {q.occasion}
              <br />
              {q.deliveryDate?.toISOString().slice(0, 10)} · {q.cities.join(", ")}
            </td>
            <td className="px-4 py-3 text-xs">
              {q.brandingNeeds.join(", ")}
              {q.logoKey && (
                <a className="block underline" href={storage().publicUrl(q.logoKey)} target="_blank" rel="noopener">
                  logo
                </a>
              )}
            </td>
            <td className="px-4 py-3">
              <Badge>{q.source}</Badge>
            </td>
            <td className="px-4 py-3">
              <form action={setQuoteStatus.bind(null, q.id)} className="flex gap-1">
                <select name="status" defaultValue={q.status} className="field !min-h-8 !w-36 !py-1 !text-xs">
                  {["new", "contacted", "proposal_sent", "won", "lost"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button className="rounded-full border border-cream-300 px-2 text-xs">✓</button>
              </form>
              {q.notes && <p className="mt-2 max-w-xs whitespace-pre-line text-xs text-muted">{q.notes}</p>}
            </td>
          </tr>
        ))}
      </Table>
      <p className="mt-4 text-xs text-muted">Proposal builder, proforma from quote and branding proofs (approve/request changes via secure link) are Phase 2 — the data model (QuoteItem, BrandingProof) is in place.</p>
    </Shell>
  );
}
