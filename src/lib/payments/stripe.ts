import "server-only";
import Stripe from "stripe";
import { env } from "../env";
import type { PaymentProvider } from "./types";

let s: Stripe | null = null;
export const stripeClient = () => (s ??= new Stripe(env.stripeKey()));

// Metody płatności (BLIK, Przelewy24, karty, Apple Pay, Google Pay) włącza się w panelu Stripe.
export const stripe: PaymentProvider = {
  name: "stripe",
  async createCheckout(i) {
    const site = env.siteUrl();
    // Stripe przyjmuje termin od 30 min do 24 h od utworzenia sesji.
    const now = Math.floor(Date.now() / 1000);
    const expires = Math.min(Math.max(Math.floor(new Date(i.expiresAt).getTime() / 1000), now + 31 * 60), now + 23 * 3600 + 55 * 60);
    const session = await stripeClient().checkout.sessions.create({
      mode: "payment",
      customer_email: i.email,
      locale: "pl",
      line_items: i.lines.map((l) => ({
        quantity: l.quantity,
        price_data: { currency: "pln", unit_amount: l.priceGrosze, product_data: { name: l.name } },
      })),
      success_url: `${site}/zamowienie/${i.publicToken}`,
      cancel_url: `${site}/zamowienie/${i.publicToken}`,
      expires_at: expires,
      metadata: { orderId: i.orderId },
      payment_intent_data: { metadata: { orderId: i.orderId }, description: i.description },
    });
    if (!session.url) throw new Error("Stripe nie zwrócił adresu płatności");
    return { paymentId: session.id, checkoutUrl: session.url };
  },
  async getOutcome(sessionId) {
    const ss = await stripeClient().checkout.sessions.retrieve(sessionId);
    const orderId = ss.metadata?.orderId ?? null;
    if (ss.payment_status === "paid" || ss.payment_status === "no_payment_required") return { orderId, outcome: "paid" };
    if (ss.status === "expired") return { orderId, outcome: "expired" };
    return { orderId, outcome: "pending" };
  },
  async cancel(sessionId) {
    try { await stripeClient().checkout.sessions.expire(sessionId); } catch { /* sesja już zamknięta lub opłacona */ }
  },
};
