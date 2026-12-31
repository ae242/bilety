import "server-only";
import createMollieClient, { PaymentStatus, Locale } from "@mollie/api-client";
import { env } from "../env";
import type { PaymentProvider, PaymentOutcome } from "./types";

function client() {
  const key = env.mollieKey();
  // Diagnostyka bez ujawniania klucza: poprawny klucz to test_… albo live_… (30 znaków po prefiksie).
  if (!/^(test|live)_[A-Za-z0-9]{30}$/.test(key))
    console.error(`MOLLIE_API_KEY ma nieoczekiwany format: zaczyna się od „${key.slice(0, 5)}”, długość ${key.length}. Oczekiwany test_… lub live_… (35/35 znaków).`);
  return createMollieClient({ apiKey: key });
}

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
    const back = i.kind === "shop" ? `${site}/plyty/zamowienie/${i.publicToken}` : `${site}/zamowienie/${i.publicToken}`;
    const p = await client().payments.create({
      amount: { currency: "PLN", value: (i.totalGrosze / 100).toFixed(2) },
      description: i.description.slice(0, 255),
      redirectUrl: back,
      cancelUrl: back,
      webhookUrl: site.startsWith("https://") ? `${site}/api/webhooks/mollie` : undefined,
      locale: Locale.pl_PL,
      metadata: { orderId: i.orderId, kind: i.kind ?? "tickets" },
    });
    const url = p.getCheckoutUrl();
    if (!url) throw new Error("Mollie nie zwróciło adresu płatności");
    return { paymentId: p.id, checkoutUrl: url };
  },
  async getOutcome(paymentId) {
    const p = await client().payments.get(paymentId);
    const meta = p.metadata as { orderId?: string; kind?: string } | null;
    return { orderId: meta?.orderId ?? null, outcome: toOutcome(p.status), kind: meta?.kind === "shop" || meta?.kind === "donation" ? meta.kind : "tickets" };
  },
  async cancel(paymentId) {
    try { await client().payments.cancel(paymentId); } catch { /* płatność nie do anulowania (np. już opłacona) */ }
  },
};

/** Darowizna: sama płatność w Mollie, bez zamówienia w naszej bazie (nie zapisujemy danych darczyńcy). */
export async function createDonation(grosze: number): Promise<string> {
  const site = env.siteUrl();
  const c = client();
  const p = await c.payments.create({
    amount: { currency: "PLN", value: (grosze / 100).toFixed(2) },
    description: "Darowizna na cele statutowe – Fandango Polska",
    redirectUrl: `${site}/wesprzyj/dziekujemy`,
    cancelUrl: `${site}/wesprzyj`,
    webhookUrl: site.startsWith("https://") ? `${site}/api/webhooks/mollie` : undefined,
    locale: Locale.pl_PL,
    metadata: { kind: "donation" },
  });
  const url = p.getCheckoutUrl();
  if (!url) throw new Error("Mollie nie zwróciło adresu płatności");
  // po powrocie strona podziękowania sprawdza stan tej płatności
  await c.payments.update(p.id, { redirectUrl: `${site}/wesprzyj/dziekujemy?p=${p.id}` });
  return url;
}

/** Stan darowizny na stronę podziękowania; null, gdy to nie jest płatność darowizny. */
export async function donationStatus(paymentId: string): Promise<PaymentOutcome | null> {
  try {
    const p = await client().payments.get(paymentId);
    return (p.metadata as { kind?: string } | null)?.kind === "donation" ? toOutcome(p.status) : null;
  } catch {
    return null;
  }
}
