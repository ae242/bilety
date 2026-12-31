export type CheckoutInput = {
  orderId: string;
  publicToken: string;
  email: string;
  description: string;
  totalGrosze: number;
  lines: { name: string; priceGrosze: number; quantity: number }[];
  expiresAt: string;
  /** Zamówienie ze sklepu (płyty) – inna strona powrotu i inna obsługa w webhooku. */
  kind?: "tickets" | "shop";
};

/** Stan płatności po stronie bramki, sprowadzony do tego, co obchodzi system biletowy. */
export type PaymentOutcome = "paid" | "failed" | "expired" | "pending";

export interface PaymentProvider {
  name: "mollie" | "stripe";
  /** Tworzy płatność i zwraca adres strony płatności bramki. */
  createCheckout(input: CheckoutInput): Promise<{ paymentId: string; checkoutUrl: string }>;
  /** Pobiera aktualny stan płatności bezpośrednio z bramki (nie ufamy treści webhooka). */
  getOutcome(paymentId: string): Promise<{ orderId: string | null; outcome: PaymentOutcome; kind: "tickets" | "shop" | "donation" }>;
  /** Zamyka niewykorzystaną płatność (np. stary link przed wystawieniem nowego). Błędy są ignorowane. */
  cancel?(paymentId: string): Promise<void>;
}
