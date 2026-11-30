/**
 * Polite HTTP client for partner sources:
 *  - identifies itself with a descriptive User-Agent
 *  - honours robots.txt (Disallow rules for our UA / *) and Crawl-delay
 *  - throttles to one request per `minIntervalMs` (default 1.5s)
 *  - caches JSON responses on disk for `cacheTtlMs` to avoid repeat load
 *  - retries with backoff on 429/5xx
 */
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export const PARTNER_UA =
  process.env.PARTNER_USER_AGENT ?? "MonarchCatalogueSync/1.0 (+authorised partner integration; contact: see monarch site)";

export class PoliteClient {
  private last = 0;
  private robots: { disallow: string[]; delayMs: number } | null = null;
  constructor(
    private base: string,
    private opts: { minIntervalMs?: number; cacheTtlMs?: number; respectRobots?: boolean } = {},
  ) {}

  private async loadRobots() {
    if (this.robots || this.opts.respectRobots === false) return;
    this.robots = { disallow: [], delayMs: 0 };
    try {
      const res = await fetch(new URL("/robots.txt", this.base), { headers: { "User-Agent": PARTNER_UA } });
      if (!res.ok) return;
      const txt = await res.text();
      // Parse groups; apply rules for "*" (we have no specific UA group)
      let applies = false;
      let lastWasAgent = false;
      for (const raw of txt.split(/\r?\n/)) {
        const line = raw.replace(/#.*/, "").trim();
        const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
        if (!m) continue;
        const [, k, v] = m;
        const key = k.toLowerCase();
        if (key === "user-agent") {
          applies = lastWasAgent ? applies || v === "*" : v === "*";
          lastWasAgent = true;
          continue;
        }
        lastWasAgent = false;
        if (!applies) continue;
        if (key === "disallow" && v) this.robots.disallow.push(v);
        if (key === "crawl-delay") this.robots.delayMs = Math.max(this.robots.delayMs, Number(v) * 1000 || 0);
      }
    } catch {
      /* robots unavailable → proceed with default throttle */
    }
  }

  allowed(url: string) {
    if (!this.robots) return true;
    const p = new URL(url).pathname;
    return !this.robots.disallow.some((d) => p.startsWith(d));
  }

  private async throttle() {
    const gap = Math.max(this.opts.minIntervalMs ?? 1500, this.robots?.delayMs ?? 0);
    const wait = this.last + gap - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this.last = Date.now();
  }

  async get(url: string, init: RequestInit = {}, attempt = 0): Promise<Response> {
    await this.loadRobots();
    if (!this.allowed(url)) throw new Error(`robots.txt disallows ${url}`);
    await this.throttle();
    const res = await fetch(url, { ...init, headers: { "User-Agent": PARTNER_UA, Accept: "application/json, image/*", ...(init.headers ?? {}) } });
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      const retryAfter = Number(res.headers.get("retry-after")) * 1000 || 2000 * 2 ** attempt;
      await new Promise((r) => setTimeout(r, retryAfter));
      return this.get(url, init, attempt + 1);
    }
    return res;
  }

  async json<T>(url: string, init?: RequestInit): Promise<{ data: T; headers: Headers }> {
    const ttl = this.opts.cacheTtlMs ?? 30 * 60_000;
    const key = crypto.createHash("sha1").update(url + JSON.stringify(init?.headers ?? {})).digest("hex");
    const file = path.resolve(process.cwd(), ".data/cache/partner", `${key}.json`);
    try {
      const stat = await fs.stat(file);
      if (Date.now() - stat.mtimeMs < ttl) {
        const cached = JSON.parse(await fs.readFile(file, "utf8"));
        return { data: cached.data, headers: new Headers(cached.headers) };
      }
    } catch {
      /* miss */
    }
    const res = await this.get(url, init);
    if (!res.ok) throw new Error(`GET ${url} → ${res.status}`);
    const data = (await res.json()) as T;
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => (headers[k] = v));
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify({ data, headers }));
    return { data, headers: res.headers };
  }

  async buffer(url: string): Promise<Buffer> {
    const res = await this.get(url);
    if (!res.ok) throw new Error(`GET ${url} → ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
}
