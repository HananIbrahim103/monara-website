/**
 * Background worker (Postgres-backed queue — no Redis needed).
 *   npm run jobs:work
 * - processes queued Jobs (WhatsApp retries with backoff → email fallback to staff)
 * - runs the partner sync every PARTNER_SYNC_INTERVAL_HOURS (default 6)
 * Uses SELECT … FOR UPDATE SKIP LOCKED so several workers can run safely.
 */
import { db } from "../src/lib/db";
import { runPartnerSync } from "../src/lib/partner/sync";
import { whatsappConfigured } from "../src/lib/whatsapp";
import { notifyStaff } from "../src/lib/notify";

const INTERVAL_H = Number(process.env.PARTNER_SYNC_INTERVAL_HOURS ?? 6);
let lastSync = 0;

async function claim() {
  const rows = await db.$queryRaw<{ id: string }[]>`
    UPDATE "Job" SET status = 'running', attempts = attempts + 1, "updatedAt" = now()
    WHERE id = (SELECT id FROM "Job" WHERE status = 'queued' AND "runAt" <= now() ORDER BY "runAt" FOR UPDATE SKIP LOCKED LIMIT 1)
    RETURNING id`;
  return rows[0] ? db.job.findUnique({ where: { id: rows[0].id } }) : null;
}

async function handle(job: NonNullable<Awaited<ReturnType<typeof claim>>>) {
  if (job.type === "whatsapp_retry") {
    const { messageId } = job.payload as { messageId: string };
    const m = await db.whatsAppMessage.findUniqueOrThrow({ where: { id: messageId } });
    if (!whatsappConfigured() || m.attempts >= 4) {
      await notifyStaff(`WhatsApp delivery failed (${m.kind})`, [["To", m.to], ["Ref", `${m.refType} ${m.refId}`], ["Error", m.error], ["Message", m.body]]);
      return;
    }
    const { sendWhatsApp } = await import("../src/lib/whatsapp");
    await sendWhatsApp({ to: m.to, body: m.body, kind: m.kind, refType: m.refType ?? undefined, refId: m.refId ?? undefined, mediaUrl: m.mediaUrl ?? undefined });
  }
}

async function tick() {
  for (let job = await claim(); job; job = await claim()) {
    try {
      await handle(job);
      await db.job.update({ where: { id: job.id }, data: { status: "done" } });
    } catch (e) {
      const retry = job.attempts < 5;
      await db.job.update({ where: { id: job.id }, data: { status: retry ? "queued" : "failed", lastError: (e as Error).message, runAt: new Date(Date.now() + 2 ** job.attempts * 60_000) } });
    }
  }
  if (Date.now() - lastSync > INTERVAL_H * 3_600_000) {
    lastSync = Date.now();
    runPartnerSync({ sourceKey: "june_flowers", trigger: "schedule" }).catch((e) => console.warn("[worker] partner sync skipped:", (e as Error).message));
  }
}

console.log("[worker] started");
setInterval(() => tick().catch((e) => console.error("[worker]", e)), 15_000);
tick();
