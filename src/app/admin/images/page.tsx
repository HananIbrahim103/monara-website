import Link from "next/link";
import type { ImageStatus, Prisma } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell } from "@/components/admin/Shell";
import { ImageReview } from "@/components/admin/ImageReview";

export const dynamic = "force-dynamic";

export default async function ImagesPage({ searchParams }: { searchParams: Promise<{ status?: string; source?: string; product?: string }> }) {
  const user = await requireRole();
  const sp = await searchParams;
  const status = (sp.status ?? "needs_review") as ImageStatus | "all";
  const where: Prisma.ProductImageWhereInput = {
    ...(status !== "all" ? { status } : {}),
    ...(sp.source ? { source: sp.source } : {}),
    ...(sp.product ? { productId: sp.product } : {}),
  };
  const [images, counts] = await Promise.all([
    db.productImage.findMany({ where, include: { product: { select: { id: true, name: true, status: true, source: true } } }, orderBy: [{ productId: "asc" }, { sortOrder: "asc" }], take: 240 }),
    db.productImage.groupBy({ by: ["status"], _count: true }),
  ]);
  const tabs: (ImageStatus | "all")[] = ["needs_review", "approved", "rejected", "all"];
  return (
    <Shell user={user} title="Image review">
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        {tabs.map((t) => (
          <Link key={t} href={`/admin/images?status=${t}${sp.source ? `&source=${sp.source}` : ""}`} className={`rounded-full border px-4 py-2 ${status === t ? "border-plum-700 bg-plum-700 text-logo-cream" : "border-cream-300"}`}>
            {t.replace("_", " ")} {t !== "all" && `(${counts.find((c) => c.status === t)?._count ?? 0})`}
          </Link>
        ))}
        <span className="mx-2 text-muted">|</span>
        {["", "june_flowers", "monarch_upload", "demo_openverse"].map((s) => (
          <Link key={s} href={`/admin/images?status=${status}${s ? `&source=${s}` : ""}`} className={`rounded-full px-3 py-1.5 ${sp.source === s || (!sp.source && !s) ? "bg-cream-200" : ""}`}>
            {s || "all sources"}
          </Link>
        ))}
      </div>
      <ImageReview
        images={images.map((i) => ({
          id: i.id,
          url: i.url1x1 ?? i.url4x5 ?? null,
          sourceUrl: i.sourceUrl,
          status: i.status,
          score: i.score,
          reason: i.reason,
          isPrimary: i.isPrimary,
          productId: i.product.id,
          productName: i.product.name,
          productStatus: i.product.status,
          source: i.source,
          attribution: i.attribution,
        }))}
      />
    </Shell>
  );
}
