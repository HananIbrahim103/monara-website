/**
 * Run the June Flowers sync from the command line.
 *   npm run partner:sync               # full catalogue (detects removals)
 *   npm run partner:sync -- --limit 20 # quick batch
 */
import { db } from "../src/lib/db";
import { runPartnerSync } from "../src/lib/partner/sync";
import { writePartnerReport } from "./partner-report";

const i = process.argv.indexOf("--limit");
const limit = i > -1 ? Number(process.argv[i + 1]) : undefined;

runPartnerSync({ sourceKey: "june_flowers", trigger: "manual", limit, actor: "cli" })
  .then(async ({ stats }) => {
    console.table(stats);
    await writePartnerReport(db);
  })
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
