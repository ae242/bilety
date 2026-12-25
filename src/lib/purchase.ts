/** Zakup wysyłamy do GA4 tylko tuż po płatności – późniejsze otwarcie zamówienia (inne urządzenie, obsługa) nie dubluje przychodu. */
export const PURCHASE_WINDOW_MS = 60 * 60_000;
export function freshPayment(paidAt: string | null | undefined, now = Date.now()): boolean {
  if (!paidAt) return false;
  return now - Date.parse(paidAt) <= PURCHASE_WINDOW_MS;
}
