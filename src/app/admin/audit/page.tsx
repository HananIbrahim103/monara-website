import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell, Table } from "@/components/admin/Shell";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const user = await requireRole(["admin"]);
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <Shell user={user} title="Audit log">
      <Table head={["When", "Actor", "Action", "Entity", "Data"]}>
        {logs.map((l) => (
          <tr key={l.id} className="align-top">
            <td className="px-4 py-2 text-xs">{l.createdAt.toISOString().slice(0, 19).replace("T", " ")}</td>
            <td className="px-4 py-2">{l.actor}</td>
            <td className="px-4 py-2">{l.action}</td>
            <td className="px-4 py-2 text-xs">
              {l.entity} {l.entityId?.slice(0, 24)}
            </td>
            <td className="max-w-lg break-all px-4 py-2 font-mono text-[0.7rem] text-muted">{l.data ? JSON.stringify(l.data).slice(0, 300) : ""}</td>
          </tr>
        ))}
      </Table>
    </Shell>
  );
}
