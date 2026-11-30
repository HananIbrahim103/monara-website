/** Route-handler helpers: same-origin (CSRF) check, rate limiting, JSON errors. */
import { NextResponse, type NextRequest } from "next/server";
import type { ZodError } from "zod";

/**
 * CSRF defence for cookie-authenticated, state-changing requests: require the
 * Origin (or Referer) host to match this host. Combined with SameSite=Lax cookies.
 */
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin") ?? req.headers.get("referer");
  if (!origin) return process.env.NODE_ENV !== "production"; // tools/tests in dev
  try {
    const o = new URL(origin);
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return o.host === host;
  } catch {
    return false;
  }
}

// In-memory sliding window. For multi-instance production, back this with Redis (see docs/ARCHITECTURE.md).
const buckets = new Map<string, number[]>();
export function rateLimit(req: NextRequest, key: string, limit: number, windowMs: number) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const k = `${key}:${ip}`;
  const now = Date.now();
  const hits = (buckets.get(k) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  buckets.set(k, hits);
  if (buckets.size > 10_000) buckets.clear();
  return hits.length <= limit;
}

export const jsonError = (status: number, error: string, extra?: object) => NextResponse.json({ error, ...extra }, { status });

export function guard(req: NextRequest, opts: { key: string; limit: number; windowMs?: number }) {
  if (!sameOrigin(req)) return jsonError(403, "forbidden");
  if (!rateLimit(req, opts.key, opts.limit, opts.windowMs ?? 60_000)) return jsonError(429, "too_many_requests");
  return null;
}

export const zodError = (e: ZodError) => jsonError(422, "invalid", { issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
