/**
 * One-command local start:  npm run dev
 *
 *  1. Starts an embedded PostgreSQL (unless DATABASE_URL points somewhere else, e.g. docker-compose)
 *  2. Applies migrations
 *  3. Seeds sample data on first run
 *  4. Runs `next dev` (PORT env, default 3000)
 */
import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import { LOCAL_DATABASE_URL, LOCAL_DB, startLocalDb } from "./local-db";

const PORT = process.env.PORT ?? "3000";

function portOpen(port: number) {
  return new Promise<boolean>((resolve) => {
    const s = net.connect(port, "127.0.0.1", () => {
      s.destroy();
      resolve(true);
    });
    s.on("error", () => resolve(false));
  });
}

const run = (cmd: string, args: string[], env: NodeJS.ProcessEnv) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", env, shell: process.platform === "win32" });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
};

async function main() {
  const external = process.env.DATABASE_URL && !process.env.DATABASE_URL.includes(`:${LOCAL_DB.port}/`);
  let pg: Awaited<ReturnType<typeof startLocalDb>>["pg"] | null = null;
  const env = { ...process.env, DATABASE_URL: external ? process.env.DATABASE_URL : LOCAL_DATABASE_URL };

  if (!external) {
    if (await portOpen(LOCAL_DB.port)) console.log(`[db] PostgreSQL already listening on :${LOCAL_DB.port}`);
    else pg = (await startLocalDb()).pg;
  }

  console.log("[db] applying migrations…");
  run("npx", ["prisma", "migrate", "deploy"], env);
  try {
    run("npx", ["prisma", "generate"], env);
  } catch {
    // On Windows the engine file is locked if another dev server is running; the existing client is fine.
    console.warn("[db] prisma generate skipped (engine file in use — is another `npm run dev` already running?)");
  }

  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } });
  const products = await db.product.count().catch(() => 0);
  await db.$disconnect();
  if (!products) {
    console.log("[db] empty database → seeding sample data (first run takes a few minutes: partner images are fetched politely)…");
    run("npx", ["tsx", "prisma/seed.ts"], env);
  }

  const next = spawn("npx", ["next", "dev", "-p", PORT], { stdio: "inherit", env, shell: process.platform === "win32" });
  const stop = async () => {
    next.kill();
    if (pg) await pg.stop().catch(() => {});
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  next.on("exit", stop);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
