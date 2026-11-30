/**
 * Payment providers.
 *  - stripe: Stripe Checkout (cards + Apple Pay + Google Pay via automatic payment methods). Default.
 *  - demo:   no-money simulation, only when Stripe isn't configured and NODE_ENV !== production.
 * Add Network International / Telr / Tabby / Tamara by implementing PaymentProvider
 * (ask the business before enabling any new provider).
 * No card data ever touches our servers.
 */
import Stripe from "stripe";
import type { Order, OrderItem } from "@prisma/client";

export interface SessionResult {
  redirectUrl: string;
  providerRef: string;
}

export interface PaymentProvider {
  key: "stripe" | "demo";
  createSession(order: Order & { items: OrderItem[] }, urls: { success: string; cancel: string }): Promise<SessionResult>;
}

let stripeClient: Stripe | null = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  stripeClient ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripeClient;
}

const stripeProvider: PaymentProvider = {
  key: "stripe",
  async createSession(order, urls) {
    const s = stripe()!;
    const lines: Stripe.Checkout.SessionCreateParams.LineItem[] = order.items.map((i) => ({
      quantity: i.qty,
      price_data: { currency: "aed", unit_amount: i.unitFils, product_data: { name: i.variantName ? `${i.name} — ${i.variantName}` : i.name } },
    }));
    if (order.deliveryFils > 0) lines.push({ quantity: 1, price_data: { currency: "aed", unit_amount: order.deliveryFils, product_data: { name: "Delivery" } } });
    const session = await s.checkout.sessions.create({
      mode: "payment",
      line_items: lines,
      customer_email: order.email,
      client_reference_id: order.id,
      metadata: { orderId: order.id, orderNumber: order.number },
      locale: order.locale === "ar" ? "auto" : "en",
      success_url: urls.success,
      cancel_url: urls.cancel,
      ...(order.discountFils > 0 ? {} : {}),
    });
    return { redirectUrl: session.url!, providerRef: session.id };
  },
};

const demoProvider: PaymentProvider = {
  key: "demo",
  async createSession(order) {
    return { redirectUrl: `/api/payments/demo?token=${order.publicToken}`, providerRef: `demo_${order.id}` };
  },
};

export function demoPaymentsAllowed() {
  return !process.env.STRIPE_SECRET_KEY && process.env.NODE_ENV !== "production" ? true : process.env.ALLOW_DEMO_PAYMENTS === "true";
}

export function paymentProvider(requested: string): PaymentProvider | null {
  if (requested === "stripe" && stripe()) return stripeProvider;
  if ((requested === "demo" || requested === "stripe") && demoPaymentsAllowed()) return demoProvider;
  return null;
}

export function availableMethods() {
  return { stripe: Boolean(stripe()), demo: demoPaymentsAllowed() };
}
