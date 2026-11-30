import { NextResponse, type NextRequest } from "next/server";
import { stripe } from "@/lib/payments";
import { markOrderPaid } from "@/lib/orders";
import { db } from "@/lib/db";

/** Stripe webhook: checkout.session.completed → mark order paid (idempotent). */
export async function POST(req: NextRequest) {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return NextResponse.json({ error: "not_configured" }, { status: 400 });
  const sig = req.headers.get("stripe-signature") ?? "";
  let event;
  try {
    event = s.webhooks.constructEvent(await req.text(), sig, secret);
  } catch (e) {
    return NextResponse.json({ error: `invalid signature: ${(e as Error).message}` }, { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;
    if (orderId && session.payment_status === "paid") {
      await db.payment.updateMany({ where: { orderId, providerRef: session.id }, data: { status: "succeeded" } });
      await markOrderPaid(orderId, "stripe", session.id, { id: session.id, amount_total: session.amount_total });
    }
  }
  if (event.type === "checkout.session.expired") {
    await db.payment.updateMany({ where: { providerRef: event.data.object.id }, data: { status: "failed" } });
  }
  return NextResponse.json({ received: true });
}
