import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Shell, Table } from "@/components/admin/Shell";
import { setLeadStatus } from "../actions";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const user = await requireRole();
  const leads = await db.lead.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <Shell user={user} title="Leads, callbacks & newsletter">
      <Table head={["When", "Kind", "Name", "Contact", "Topic / time", "Message", "Status"]}>
        {leads.map((l) => (
          <tr key={l.id} className="align-top">
            <td className="px-4 py-2 text-xs text-muted">{l.createdAt.toISOString().slice(0, 16).replace("T", " ")}</td>
            <td className="px-4 py-2">
              <Badge tone={l.kind === "callback" ? "plum" : "neutral"}>{l.kind}</Badge>
            </td>
            <td className="px-4 py-2">{l.name}</td>
            <td className="px-4 py-2 text-xs">
              {l.email}
              <br />
              {l.phone}
            </td>
            <td className="px-4 py-2 text-xs">
              {l.topic} {l.preferredTime && `· ${l.preferredTime} (${l.timezone})`} {l.desk && `· ${l.desk}`}
            </td>
            <td className="max-w-xs px-4 py-2 text-xs">{l.message}</td>
            <td className="px-4 py-2">
              <form action={setLeadStatus.bind(null, l.id)} className="flex gap-1">
                <select name="status" defaultValue={l.status} className="field !min-h-8 !w-28 !py-1 !text-xs">
                  {["new", "contacted", "done"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button className="rounded-full border border-cream-300 px-2 text-xs">✓</button>
              </form>
            </td>
          </tr>
        ))}
      </Table>
    </Shell>
  );
}
