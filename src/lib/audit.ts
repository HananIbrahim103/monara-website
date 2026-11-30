import { db } from "./db";

export async function audit(actor: string, action: string, entity: string, entityId?: string | null, data?: unknown, userId?: string | null) {
  try {
    await db.auditLog.create({
      data: { actor, action, entity, entityId: entityId ?? null, data: (data ?? undefined) as never, userId: userId ?? null },
    });
  } catch (e) {
    console.error("[audit] failed", e);
  }
}
