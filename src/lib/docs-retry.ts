import "server-only";
import { db } from "./db";
import { getOrderById } from "./data";
import { sendDocEmail } from "./email";
import { firminoConfigured, issueOrderDoc } from "./firmino";

/** Od kiedy wystawiamy dokumenty automatycznie – starszych opłaconych zamówień nie ruszamy. */
export const DOCS_SINCE = "2026-12-10T00:00:00Z";

/**
 * Dosyła brakujące paragony/faktury: wystawia te z błędem lub zawieszone i wysyła mailem dokumenty,
 * które powstały po wysłaniu biletów. Limit na wywołanie chroni dzienny limit API Firmino.
 */
export async function retryDocs(limit = 25): Promise<{ issued: number; emailed: number; errors: string[] }> {
  const out = { issued: 0, emailed: 0, errors: [] as string[] };
  if (!firminoConfigured()) return out;
  const { data } = await db().from("orders").select("id,doc_status,emailed_at,doc_emailed_at")
    .eq("status", "paid").eq("source", "online").gt("total_grosze", 0).gte("paid_at", DOCS_SINCE)
    .or("doc_status.in.(none,error,pending),and(doc_status.eq.issued,doc_emailed_at.is.null)")
    .order("paid_at", { ascending: true }).limit(limit);
  for (const o of data ?? []) {
    try {
      const doc = await issueOrderDoc(o.id);
      if (!doc) continue;
      if (o.doc_status !== "issued") out.issued++;
      if (o.emailed_at && !o.doc_emailed_at) {
        const order = await getOrderById(o.id);
        if (order) { await sendDocEmail(order, doc); await db().from("orders").update({ doc_emailed_at: new Date().toISOString() }).eq("id", o.id); out.emailed++; }
      }
    } catch (e) {
      out.errors.push(`${o.id.slice(0, 8)}: ${(e as Error).message.slice(0, 160)}`);
    }
  }
  return out;
}
