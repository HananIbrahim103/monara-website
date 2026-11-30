import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { demoPaymentsAllowed } from "@/lib/payments";
import { markOrderPaid } from "@/lib/orders";

/** Demo payment: simulates a successful payment. Disabled in production unless ALLOW_DEMO_PAYMENTS=true. */
export async function GET(req: NextRequest) {
  if (!demoPaymentsAllowed()) return NextResponse.json({ error: "disabled" }, { status: 404 });
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const order = await db.order.findUnique({ where: { publicToken: token } });
  if (!order) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await db.payment.updateMany({ where: { orderId: order.id, provider: "demo", status: "pending" }, data: { status: "succeeded" } });
  await markOrderPaid(order.id, "demo", `demo_${order.id}`);
  return NextResponse.redirect(new URL(`${order.locale === "ar" ? "/ar" : ""}/order/${token}?paid=1`, req.url));
}
