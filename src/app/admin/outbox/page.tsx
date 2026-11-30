import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Shell, Table } from "@/components/admin/Shell";
import { whatsappConfigured } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function Outbox() {
  const user = await requireRole();
  const [emails, wa] = await Promise.all([db.outboxEmail.findMany({ orderBy: { createdAt: "desc" }, take: 60 }), db.whatsAppMessage.findMany({ orderBy: { createdAt: "desc" }, take: 60 })]);
  return (
    <Shell user={user} title="Email & WhatsApp log">
      <p className="mb-6 text-sm text-muted">
        Email provider: {process.env.RESEND_API_KEY ? "Resend" : "log only (set RESEND_API_KEY)"} · WhatsApp: {whatsappConfigured() ? "Cloud API" : "log only + wa.me fallback (set WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID)"}
      </p>
      <h2 className="mb-3 text-2xl">WhatsApp</h2>
      <Table head={["When", "Kind", "To", "Provider", "Status", "Message"]}>
        {wa.map((m) => (
          <tr key={m.id} className="align-top">
            <td className="px-4 py-2 text-xs">{m.createdAt.toISOString().slice(0, 16)}</td>
            <td className="px-4 py-2">{m.kind}</td>
            <td className="px-4 py-2">{m.to}</td>
            <td className="px-4 py-2">{m.provider}</td>
            <td className="px-4 py-2">
              <Badge tone={m.status === "sent" ? "good" : m.status === "failed" ? "bad" : "warn"}>{m.status}</Badge>
            </td>
            <td className="max-w-md whitespace-pre-line px-4 py-2 text-xs">{m.body.slice(0, 300)}</td>
          </tr>
        ))}
      </Table>
      <h2 className="mb-3 mt-10 text-2xl">Email</h2>
      <div className="grid gap-2">
        {emails.map((e) => (
          <details key={e.id} className="rounded-xl border border-cream-300 bg-[#fffdf8] p-3 text-sm">
            <summary className="cursor-pointer">
              <Badge tone={e.status === "failed" ? "bad" : "neutral"}>{e.status}</Badge> {e.createdAt.toISOString().slice(0, 16)} → {e.to} · {e.subject}
            </summary>
            <iframe title={e.subject} srcDoc={e.html} sandbox="" className="mt-3 h-[520px] w-full rounded-lg border border-cream-300 bg-white" />
          </details>
        ))}
      </div>
    </Shell>
  );
}
