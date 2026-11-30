import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { guard, jsonError, zodError } from "@/lib/http";
import { CheckoutError, checkoutSchema, createOrderFromCart } from "@/lib/orders";
import { paymentProvider } from "@/lib/payments";
import { siteUrl } from "@/lib/contact";

export async function POST(req: NextRequest) {
  const g = guard(req, { key: "checkout", limit: 10 });
  if (g) return g;
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const provider = paymentProvider(parsed.data.payment);
  if (!provider) return jsonError(422, "payment_unavailable");
  try {
    const order = await createOrderFromCart(parsed.data);
    const prefix = order.locale === "ar" ? "/ar" : "";
    const session = await provider.createSession(order, {
      success: `${siteUrl()}${prefix}/order/${order.publicToken}?paid=1`,
      cancel: `${siteUrl()}${prefix}/checkout?cancelled=1`,
    });
    await db.payment.create({ data: { orderId: order.id, provider: provider.key, providerRef: session.providerRef, amountFils: order.totalFils, status: "pending" } });
    return NextResponse.json({ redirectUrl: session.redirectUrl, orderNumber: order.number });
  } catch (e) {
    if (e instanceof CheckoutError) return jsonError(409, e.code, { detail: e.detail });
    console.error(e);
    return jsonError(500, "generic");
  }
}
