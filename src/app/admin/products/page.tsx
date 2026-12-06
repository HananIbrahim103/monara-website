import Link from "next/link";
import type { Prisma, ProductStatus } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAED } from "@/lib/money";
import { Badge, Shell, Table } from "@/components/admin/Shell";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; type?: string }> }) {
  const user = await requireRole();
  const sp = await searchParams;
  const where: Prisma.ProductWhereInput = {
    ...(sp.status ? { status: sp.status as ProductStatus } : {}),
    ...(sp.type ? { type: sp.type as never } : {}),
    ...(sp.q ? { name: { contains: sp.q, mode: "insensitive" } } : {}),
  };
  const products = await db.product.findMany({
    where,
    include: { images: { where: { isPrimary: true }, take: 1 }, _count: { select: { images: true } } },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    take: 300,
  });
  return (
    <Shell user={user} title={`Products (${products.length})`}>
      <form className="mb-5 flex flex-wrap gap-2 text-sm">
        <input name="q" defaultValue={sp.q} placeholder="Search name" className="field !w-56" />
        {[
          ["status", ["", "active", "draft", "hidden", "archived"]],
          ["type", ["", "hamper", "flowers", "cake", "bundle", "addon"]],
        ].map(([k, opts]) => (
          <select key={k as string} name={k as string} defaultValue={sp[k as "status"]} className="field !w-40">
            {(opts as string[]).map((o) => (
              <option key={o} value={o}>
                {o || `any ${k}`}
              </option>
            ))}
          </select>
        ))}
        <button className="btn btn-outline !min-h-10 text-ink">Filter</button>
      </form>
      <p className="mb-4 text-xs text-muted">New Monàra products: create via seed/API for now; full create form + image upload is in the Phase 2 backlog (docs/PLAN.md).</p>
      <Table head={["", "Product", "Type", "Price", "Status", "Images", "Flags"]}>
        {products.map((p) => (
          <tr key={p.id} className="hover:bg-cream-100/60">
            <td className="px-4 py-2">
              {p.images[0]?.url1x1 && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.images[0].url1x1} alt="" className="h-12 w-12 rounded-lg object-cover" />
              )}
            </td>
            <td className="px-4 py-2">
              <Link href={`/admin/products/${p.id}`} className="font-medium text-plum-700 hover:underline">
                {p.name}
              </Link>
            </td>
            <td className="px-4 py-2">{p.type}</td>
            <td className="px-4 py-2">
              {formatAED(p.priceFils)}
            </td>
            <td className="px-4 py-2">
              <Badge tone={p.status === "active" ? "good" : p.status === "draft" ? "warn" : "neutral"}>{p.status}</Badge>
            </td>
            <td className="px-4 py-2">
              <Link href={`/admin/images?status=all&product=${p.id}`} className="underline">
                {p._count.images}
              </Link>
            </td>
            <td className="px-4 py-2 text-xs">
              {p.isSample && <Badge tone="warn">sample</Badge>} {p.priceIsPlaceholder && <Badge tone="warn">sample price</Badge>}
            </td>
          </tr>
        ))}
      </Table>
    </Shell>
  );
}
