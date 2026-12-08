import "server-only";
import createMollieClient, { PaymentStatus, Locale } from "@mollie/api-client";
import { env } from "../env";
import type { PaymentProvider, PaymentOutcome } from "./types";

const client = () => createMollieClient({ apiKey: env.mollieKey() });

function toOutcome(s: PaymentStatus): PaymentOutcome {
  if (s === PaymentStatus.paid) return "paid";
  if (s === PaymentStatus.expired) return "expired";
  if (s === PaymentStatus.failed || s === PaymentStatus.canceled) return "failed";
  return "pending";
}

// Bez wskazanej metody Mollie pokazuje wszystkie metody włączone w panelu:
// BLIK, Przelewy24, karty, Apple Pay, Google Pay.
export const mollie: PaymentProvider = {
  name: "mollie",
  async createCheckout(i) {
    const site = env.siteUrl();
    const p = await client().payments.create({
      amount: { currency: "PLN", value: (i.totalGrosze / 100).toFixed(2) },
      description: i.description.slice(0, 255),
      redirectUrl: `${site}/zamowienie/${i.publicToken}`,
      cancelUrl: `${site}/zamowienie/${i.publicToken}`,
      webhookUrl: site.startsWith("https://") ? `${site}/api/webhooks/mollie` : undefined,
      locale: Locale.pl_PL,
      metadata: { orderId: i.orderId },
    });
    const url = p.getCheckoutUrl();
    if (!url) throw new Error("Mollie nie zwróciło adresu płatności");
    return { paymentId: p.id, checkoutUrl: url };
  },
  async getOutcome(paymentId) {
    const p = await client().payments.get(paymentId);
    const meta = p.metadata as { orderId?: string } | null;
    return { orderId: meta?.orderId ?? null, outcome: toOutcome(p.status) };
  },
};
