import { type NextRequest } from "next/server";
import Papa from "papaparse";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

/** CSV exports for reporting (staff only). ?type=events|orders|quotes */
export async function GET(req: NextRequest) {
  const u = await currentUser();
  if (!u || !["admin", "staff"].includes(u.role)) return new Response("Forbidden", { status: 403 });
  const type = req.nextUrl.searchParams.get("type") ?? "orders";
  let rows: Record<string, unknown>[] = [];
  if (type === "events") rows = (await db.analyticsEvent.findMany({ orderBy: { createdAt: "desc" }, take: 50000 })).map((e) => ({ at: e.createdAt.toISOString(), name: e.name, path: e.path, props: JSON.stringify(e.props) }));
  if (type === "orders")
    rows = (await db.order.findMany({ include: { items: true }, orderBy: { createdAt: "desc" } })).map((o) => ({
      number: o.number,
      at: o.createdAt.toISOString(),
      status: o.status,
      audience: o.audience,
      totalAED: o.totalFils / 100,
      vatAED: o.vatFils / 100,
      partnerItems: o.items.filter((i) => i.source === "june_flowers").length,
    }));
  if (type === "quotes") rows = (await db.quote.findMany({ orderBy: { createdAt: "desc" } })).map((q) => ({ ref: q.reference, at: q.createdAt.toISOString(), company: q.companyName, qty: q.quantity, budget: q.budgetPerGift, status: q.status, source: q.source }));
  return new Response(Papa.unparse(rows), { headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="monarch-${type}.csv"` } });
}
