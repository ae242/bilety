import { syncOrderToMailerLite } from "./mailerlite";
import "server-only";
import { db } from "./db";
import { provider, type PaymentOutcome } from "./payments";
import { getOrderById } from "./data";
import { sendTicketsEmail } from "./email";
import { issueOrderDoc, type IssuedDoc } from "./firmino";

/**
 * Jedno miejsce, w którym stan płatności zmienia zamówienie. Wołane z webhooków
 * i ze strony zamówienia (gdy webhook jeszcze nie dotarł). Bezpieczne do wielokrotnego wywołania.
 */
export async function applyOutcome(orderId: string, outcome: PaymentOutcome): Promise<string> {
  if (outcome === "pending") return "pending";
  if (outcome === "paid") {
    const { data, error } = await db().rpc("mark_order_paid", { p_order_id: orderId });
    if (error) throw error;
    if (data === "paid") {
      const order = await getOrderById(orderId);
      if (order) {
        // paragon/faktura z Firmino – błąd nie wstrzymuje biletów (dokument dośle zadanie dzienne albo panel)
        let doc: IssuedDoc | null = null;
        try { doc = await issueOrderDoc(orderId); } catch (e) { console.error("Firmino: dokument nie powstał", orderId, (e as Error).message); }
        try {
          await sendTicketsEmail(order, undefined, doc);
          const now = new Date().toISOString();
          await db().from("orders").update({ emailed_at: now, ...(doc ? { doc_emailed_at: now } : {}) }).eq("id", orderId);
        } catch (e) {
          console.error("Wysyłka biletów nie powiodła się", orderId, e);
        }
        // newsletter: tylko przy zgodzie marketingowej; błąd MailerLite nie wpływa na zamówienie
        try { await syncOrderToMailerLite(orderId); } catch (e) { console.error("MailerLite: nie dodano kupującego", orderId, (e as Error).message); }
      }
    }
    if (data === "conflict") console.error("KONFLIKT: płatność za miejsca sprzedane innym – zwrot ręczny", orderId);
    return data as string;
  }
  // Rezerwacja 24 h: porzucona lub wygasła sesja płatności nie kończy rezerwacji – klient może zapłacić ponownie
  // z tego samego linku, dopóki nie minie termin (wtedy zwalnia ją expire_stale_orders).
  const { data: r } = await db().from("orders").select("reservation,expires_at").eq("id", orderId).maybeSingle();
  if (r?.reservation && new Date(r.expires_at).getTime() > Date.now()) return "pending";
  const { data, error } = await db().rpc("mark_order_failed", { p_order_id: orderId, p_status: outcome === "expired" ? "expired" : "cancelled" });
  if (error) throw error;
  return data as string;
}

/** Sprawdza płatność w bramce i aktualizuje zamówienie. */
export async function syncPayment(providerName: string, paymentId: string, rawPayload?: unknown): Promise<string> {
  const p = provider(providerName);
  const { orderId, outcome, kind } = await p.getOutcome(paymentId);
  if (kind === "donation") return "donation"; // darowizny nie mają zamówienia w bazie
  if (kind === "shop") {
    if (!orderId) return "no_order";
    const { applyShopOutcome } = await import("./shop");
    return applyShopOutcome(orderId, outcome);
  }
  await db().from("payment_events").insert({ provider: p.name, external_id: paymentId, order_id: orderId, payload: rawPayload ?? { outcome } });
  if (!orderId) return "no_order";
  return applyOutcome(orderId, outcome);
}
