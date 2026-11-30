import { NextResponse, type NextRequest } from "next/server";
import { listProducts, searchProducts } from "@/lib/catalog";
import { rateLimit } from "@/lib/http";

/** Public product cards: ?ids=a,b,c | ?q=term | ?category=slug&budget=… (used by wishlist, recently viewed, concierge). */
export async function GET(req: NextRequest) {
  if (!rateLimit(req, "products", 120, 60_000)) return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  const sp = req.nextUrl.searchParams;
  const locale = sp.get("locale") === "ar" ? "ar" : "en";
  const ids = sp.get("ids")?.split(",").filter(Boolean).slice(0, 48);
  const q = sp.get("q");
  if (q) return NextResponse.json({ products: await searchProducts(q, locale, 24) });
  const products = await listProducts(
    {
      ids,
      category: sp.get("category") ?? undefined,
      collection: sp.get("collection") ?? undefined,
      occasion: sp.get("occasion") ?? undefined,
      budget: sp.get("budget") ?? undefined,
      limit: Math.min(48, Number(sp.get("limit") ?? 24)),
    },
    locale,
  );
  if (ids) {
    const order = new Map(ids.map((id, i) => [id, i]));
    products.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }
  return NextResponse.json({ products });
}
