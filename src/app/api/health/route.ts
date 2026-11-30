import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Liveness/readiness probe for load balancers & uptime monitors. */
export async function GET() {
  const started = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", db: "ok", latencyMs: Date.now() - started, version: process.env.APP_VERSION ?? "dev" });
  } catch (e) {
    return NextResponse.json({ status: "degraded", db: "unreachable", error: (e as Error).message.slice(0, 120) }, { status: 503 });
  }
}
