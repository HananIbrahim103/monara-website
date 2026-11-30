/**
 * Local PostgreSQL for development without Docker.
 *
 * Uses `embedded-postgres` (real PostgreSQL binaries, not an emulator) and keeps
 * data in ./.data/pg. Production should always use a managed Postgres instance
 * (see docs/DEPLOY.md) — this is purely a convenience for `npm run dev`.
 *
 * Usage: `npm run db:local` (blocks; Ctrl+C to stop), or imported by scripts/dev.ts.
 */
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";

export const LOCAL_DB = {
  port: Number(process.env.LOCAL_PG_PORT ?? 5433),
  user: "monarch",
  password: "monarch",
  database: "monarch",
};

export const LOCAL_DATABASE_URL = `postgresql://${LOCAL_DB.user}:${LOCAL_DB.password}@localhost:${LOCAL_DB.port}/${LOCAL_DB.database}?schema=public&connection_limit=5&connect_timeout=30&pool_timeout=30`;

export async function startLocalDb() {
  const dataDir = path.resolve(process.cwd(), ".data/pg");
  const fresh = !fs.existsSync(path.join(dataDir, "PG_VERSION"));
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: LOCAL_DB.user,
    password: LOCAL_DB.password,
    port: LOCAL_DB.port,
    persistent: true,
    // UTF-8 is mandatory (Arabic content); the Windows default code page is WIN1252.
    initdbFlags: ["--encoding=UTF8", "--locale=C", "--lc-collate=C", "--lc-ctype=C"],
    onLog: () => {},
    onError: (e) => console.error("[pg]", e),
  });
  if (fresh) {
    console.log("[db] Initialising local PostgreSQL cluster in .data/pg …");
    await pg.initialise();
  }
  await pg.start();
  if (fresh) {
    await pg.createDatabase(LOCAL_DB.database);
  }
  console.log(`[db] Local PostgreSQL running → ${LOCAL_DATABASE_URL}`);
  return { pg, fresh };
}

// Run standalone
if (process.argv[1] && /local-db\.(ts|js)$/.test(process.argv[1])) {
  startLocalDb()
    .then(({ pg }) => {
      const stop = async () => {
        await pg.stop();
        process.exit(0);
      };
      process.on("SIGINT", stop);
      process.on("SIGTERM", stop);
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
