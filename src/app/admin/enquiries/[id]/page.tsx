import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { waLink } from "@/lib/contact";
import { CAKE_STATUSES } from "@/lib/enquiry-status";
import { Badge, Shell } from "@/components/admin/Shell";
import { createEnquiryPaymentLink, resendEnquiryWhatsApp, setEnquiryStatus } from "../../actions";

export const dynamic = "force-dynamic";

export default async function EnquiryDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const user = await requireRole(["admin", "staff", "cake_maker"]);
  const { id } = await params;
  const { error } = await searchParams;
  const e = await db.cakeEnquiry.findUnique({ where: { id }, include: { images: true, notes: { orderBy: { createdAt: "asc" } }, maker: true } });
  if (!e) notFound();
  if (user.role === "cake_maker") {
    const maker = await db.cakeMaker.findUnique({ where: { userId: user.id } });
    if (!maker || e.makerId !== maker.id) notFound(); // makers only see enquiries routed to them
  }
  const [wa, audits] = await Promise.all([
    db.whatsAppMessage.findMany({ where: { refType: "CakeEnquiry", refId: e.id }, orderBy: { createdAt: "desc" } }),
    db.auditLog.findMany({ where: { entity: "CakeEnquiry", entityId: e.id }, orderBy: { createdAt: "desc" } }),
  ]);
  const card = e.notes.find((n) => n.author === "system")?.body.replace(/^Card: /, "");
  const statusAction = setEnquiryStatus.bind(null, e.id);
  const linkAction = createEnquiryPaymentLink.bind(null, e.id);
  const resend = resendEnquiryWhatsApp.bind(null, e.id);
  return (
    <Shell user={user} title={`Cake enquiry ${e.reference}`} actions={<a href={waLink(e.phone, `Hello ${e.customerName}, this is Monarch's cake studio about ${e.reference}.`)} target="_blank" rel="noopener" className="btn btn-primary !min-h-9 !py-1.5">Chat with customer</a>}>
      {error && <p className="mb-4 rounded-xl bg-plum-100 p-3 text-sm">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="grid content-start gap-6">
          {card && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card} alt="Enquiry card" className="w-full rounded-2xl border border-cream-300" />
          )}
          <div className="flex flex-wrap gap-3">
            {e.images.map((i) => (
              <a key={i.id} href={i.url} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.url} alt="Inspiration" className="h-28 w-28 rounded-lg object-cover" />
              </a>
            ))}
          </div>
        </div>
        <div className="grid content-start gap-6 text-sm">
          <section className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
            <p>
              <strong>{e.customerName}</strong> · {e.phone} · {e.email} {e.companyName && `· ${e.companyName}`} {e.needsInvoice && <Badge>invoice</Badge>}
            </p>
            <p className="mt-2">
              Status <Badge tone="plum">{e.status}</Badge> · Estimate {e.estimateMinFils && formatAED(e.estimateMinFils)}–{e.estimateMaxFils && formatAED(e.estimateMaxFils)} · Final {e.finalPriceFils ? formatAED(e.finalPriceFils) : "not set"}
            </p>
            <p className="mt-2 whitespace-pre-line text-muted">{e.designSummary}</p>
            {e.paymentLink && (
              <p className="mt-2">
                Payment link: <a className="underline" href={e.paymentLink}>{e.paymentLink}</a>
              </p>
            )}
          </section>
          <form action={statusAction} className="grid gap-3 rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
            <p className="font-display text-xl">Update</p>
            <select name="status" defaultValue={e.status} className="field">
              {CAKE_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
              <option>cancelled</option>
            </select>
            <input name="finalPriceAed" type="number" step="0.01" placeholder="Confirmed final price (AED) — human confirmation only" className="field" />
            <textarea name="note" placeholder="Internal note" className="field" rows={2} />
            <button className="btn btn-primary">Save</button>
          </form>
          {user.role !== "cake_maker" && (
            <form action={linkAction} className="flex flex-wrap items-end gap-2 rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
              <label>
                <span className="label">Quote → payment link</span>
                <select name="depositPct" className="field !w-44">
                  <option value="50">50% deposit</option>
                  <option value="100">Full payment</option>
                </select>
              </label>
              <button className="btn btn-plum">Create & send link</button>
              <p className="w-full text-xs text-muted">Requires a confirmed final price. The customer approves design and price before paying.</p>
            </form>
          )}
          <section className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
            <div className="flex items-center justify-between">
              <p className="font-display text-xl">WhatsApp delivery log</p>
              {user.role !== "cake_maker" && (
                <form action={resend}>
                  <button className="rounded-full border border-cream-300 px-3 py-1 text-xs">Resend to maker</button>
                </form>
              )}
            </div>
            {wa.map((m) => (
              <p key={m.id} className="mt-2 text-xs">
                <Badge tone={m.status === "sent" || m.status === "delivered" ? "good" : m.status === "failed" ? "bad" : "warn"}>{m.status}</Badge> {m.provider} → {m.to} · {m.createdAt.toISOString().slice(0, 16)} {m.error && <span className="text-muted">· {m.error}</span>}
              </p>
            ))}
          </section>
          <section className="rounded-2xl border border-cream-300 bg-[#fffdf8] p-6">
            <p className="font-display text-xl">Notes & audit trail</p>
            {e.notes.map((n) => (
              <p key={n.id} className="mt-2 text-xs">
                <strong>{n.author}</strong>: {n.body} <span className="text-muted">· {n.createdAt.toISOString().slice(0, 16)}</span>
              </p>
            ))}
            {audits.map((a) => (
              <p key={a.id} className="mt-1 text-xs text-muted">
                {a.createdAt.toISOString().slice(0, 16)} · {a.actor} · {a.action} {a.data ? JSON.stringify(a.data) : ""}
              </p>
            ))}
          </section>
        </div>
      </div>
    </Shell>
  );
}
