/**
 * Partner import report → docs/reports/partner-sync-report.md
 * (imported count, approved vs rejected images, products awaiting an image)
 *   npx tsx scripts/partner-report.ts
 */
import type { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

export async function writePartnerReport(db: PrismaClient) {
  const source = await db.partnerSource.findUnique({ where: { key: "june_flowers" } });
  if (!source) return;
  const [products, images, runs, monarchImgs] = await Promise.all([
    db.product.findMany({ where: { partnerSourceId: source.id }, include: { images: true } }),
    db.productImage.groupBy({ by: ["status"], where: { product: { partnerSourceId: source.id } }, _count: true }),
    db.partnerSyncRun.findMany({ where: { sourceId: source.id }, orderBy: { startedAt: "desc" }, take: 5 }),
    db.productImage.findMany({ where: { product: { source: "monarch" } }, include: { product: { select: { name: true, status: true } } } }),
  ]);
  const count = (s: string) => images.find((i) => i.status === s)?._count ?? 0;
  const awaiting = products.filter((p) => p.status === "draft" && !p.partnerRemovedAt);
  const published = products.filter((p) => p.status === "active");
  const lastRun = runs[0];
  const stats = (lastRun?.stats ?? {}) as Record<string, number>;
  const reasons = new Map<string, number>();
  for (const p of products)
    for (const i of p.images)
      if (i.status !== "approved")
        for (const r of (i.reason ?? "").split("; ").filter((r) => !/clean, neutral/i.test(r) && r)) reasons.set(r, (reasons.get(r) ?? 0) + 1);

  const md = `# Partner catalogue import report — ${source.name}

_Generated ${new Date().toISOString()} · adapter: \`${source.adapter}\` · written permission recorded: **${source.writtenPermissionConfirmed ? "yes" : "NO — required before production"}**_

## Summary
| Metric | Count |
|---|---|
| Products imported | **${products.length}** |
| Published (≥1 approved image) | **${published.length}** |
| Awaiting an image (kept as draft/hidden) | **${awaiting.length}** |
| Images approved automatically | **${count("approved")}** |
| Images needing human review | **${count("needs_review")}** |
| Images rejected | **${count("rejected")}** |
| Duplicate images skipped (perceptual hash) | ${stats.imagesDuplicate ?? 0} |
| Image download failures | ${stats.imagesFailed ?? 0} |

## Most common reasons an image was not auto-approved
${[...reasons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([r, n]) => `- ${r} — ${n}`).join("\n") || "- none"}

## Products awaiting an image
${awaiting.map((p) => `- ${p.name} — ${p.images.length} candidate image(s); review in Admin → Image review`).join("\n") || "- none"}

## Monarch-supplied photography (your hampers)
${monarchImgs
  .filter((i) => i.source === "monarch_upload")
  .map((i) => `- \`${(i.sourceUrl ?? "").split("/").pop()}\` → **${i.status}** (${i.product.name}${i.product.status !== "active" ? ", product hidden until an image is approved" : ""})${/MONÀRA|overlay|Cropped/i.test(i.reason ?? "") ? ` — ${i.reason}` : ""}`)
  .join("\n")}

## Recent runs
${runs.map((r) => `- ${r.startedAt.toISOString()} · ${r.trigger} · ${r.status} · ${JSON.stringify(r.stats)}`).join("\n")}

> Next steps: confirm written permission & image-use terms with June Flowers, set the markup rule, confirm their same-day cutoff, then review the "needs review" queue.
`;
  const out = path.resolve(process.cwd(), "docs/reports/partner-sync-report.md");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, md);
  console.log(`Report → ${path.relative(process.cwd(), out)}`);
}

if (process.argv[1] && /partner-report\.(ts|js)$/.test(process.argv[1])) {
  import("@prisma/client").then(async ({ PrismaClient }) => {
    const db = new PrismaClient();
    await writePartnerReport(db);
    await db.$disconnect();
  });
}
