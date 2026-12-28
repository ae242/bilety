import { NextResponse } from "next/server";
import { z } from "zod";
import { db, dbErrorCode } from "@/lib/db";
import { provider } from "@/lib/payments";
import { nipValid } from "@/lib/format";
import { COLLECTOR_FEE_LINE } from "@/lib/collector";

const Body = z.object({
  holdId: z.string().uuid(),
  email: z.string().trim().email().max(200),
  fullName: z.string().trim().min(3).max(120),
  phone: z.string().trim().max(30).optional(),
  terms: z.literal(true),
  marketing: z.boolean().optional(),
  abVariant: z.enum(["light", "pantone", "dark"]).nullish(),
  theme: z.enum(["light", "pantone", "dark"]).nullish(),
  /** miejsca z rezerwacji kupowane jako bilety ulgowe (cenę i prawo do ulgi sprawdza baza) */
  reducedSeatIds: z.array(z.number().int().positive()).max(20).optional(),
  /** bilet kolekcjonerski: wysyłka do Paczkomatu albo kurierem (koszt z bazy) */
  delivery: z.discriminatedUnion("method", [
    z.object({ method: z.literal("email") }),
    z.object({ method: z.literal("paczkomat"), locker: z.string().trim().min(4).max(12) }),
    z.object({ method: z.literal("kurier"), street: z.string().trim().min(3).max(200), postcode: z.string().trim().regex(/^\d{2}-\d{3}$/), city: z.string().trim().min(2).max(100) }),
  ]).optional(),
  /** faktura na firmę zamiast paragonu */
  invoice: z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("company"),
      nip: z.string().trim().max(20).refine(nipValid, "NIP_INVALID"),
      name: z.string().trim().min(2).max(300),
      street: z.string().trim().max(200).optional(),
      postcode: z.string().trim().max(12).optional(),
      city: z.string().trim().min(2).max(100),
    }),
    // osoba prywatna – faktura bez NIP (poza KSeF), adres wymagany
    z.object({
      kind: z.literal("person"),
      name: z.string().trim().min(3).max(300),
      street: z.string().trim().min(3).max(200),
      postcode: z.string().trim().max(12).optional(),
      city: z.string().trim().min(2).max(100),
    }),
  ]).nullish(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const nipBad = parsed.error.issues.some((i) => i.message === "NIP_INVALID");
    return NextResponse.json({ error: nipBad ? "NIP_INVALID" : "INVALID_INPUT" }, { status: 400 });
  }
  const b = parsed.data;

  const { data: order, error } = await db().rpc("create_order", {
    p_hold_id: b.holdId, p_email: b.email, p_full_name: b.fullName, p_phone: b.phone ?? null, p_marketing: !!b.marketing,
    p_reduced_seat_ids: b.reducedSeatIds ?? [],
  });
  if (error) return NextResponse.json({ error: dbErrorCode(error) }, { status: 409 });
  let o = order as { id: string; public_token: string; email: string; total_grosze: number; expires_at: string; event_id: string; shipping_grosze?: number; delivery?: string; collector_fee_grosze?: number; collector_fee_unit_grosze?: number };
  if (b.delivery && b.delivery.method !== "email") {
    const d = b.delivery;
    if (!b.phone || b.phone.replace(/\D/g, "").length < 9) { await db().rpc("mark_order_failed", { p_order_id: o.id, p_status: "cancelled" }); return NextResponse.json({ error: "SHIPPING_INVALID" }, { status: 400 }); }
    const { data: od, error: de } = await db().rpc("set_order_delivery", {
      p_order_id: o.id, p_method: d.method, p_name: b.fullName, p_phone: b.phone,
      p_street: d.method === "kurier" ? d.street : null, p_postcode: d.method === "kurier" ? d.postcode : null, p_city: d.method === "kurier" ? d.city : null,
      p_locker: d.method === "paczkomat" ? d.locker : null,
    });
    if (de) {
      await db().rpc("mark_order_failed", { p_order_id: o.id, p_status: "cancelled" });
      return NextResponse.json({ error: dbErrorCode(de) }, { status: 400 });
    }
    o = od as typeof o;
  }
  if (b.invoice) {
    const { error: ie } = await db().rpc("set_order_invoice", { p_order_id: o.id, p_nip: b.invoice.kind === "company" ? b.invoice.nip : "", p_name: b.invoice.name, p_street: b.invoice.street ?? "", p_postcode: b.invoice.postcode ?? "", p_city: b.invoice.city });
    if (ie) {
      await db().rpc("mark_order_failed", { p_order_id: o.id, p_status: "cancelled" });
      return NextResponse.json({ error: dbErrorCode(ie) }, { status: 400 });
    }
  }
  if (b.abVariant || b.theme) await db().from("orders").update({ ab_variant: b.abVariant ?? null, theme: b.theme ?? null }).eq("id", o.id);

  const [{ data: items }, { data: ev }] = await Promise.all([
    db().from("order_items").select("category_name,price_grosze,ticket_type").eq("order_id", o.id),
    db().from("events").select("title").eq("id", o.event_id).single(),
  ]);
  const lines = new Map<string, { name: string; priceGrosze: number; quantity: number }>();
  for (const it of items ?? []) {
    const k = `${it.category_name}|${it.price_grosze}|${it.ticket_type}`;
    const l = lines.get(k) ?? { name: `${ev?.title} – ${it.category_name}${it.ticket_type === "reduced" ? " (ulgowy)" : ""}`, priceGrosze: it.price_grosze, quantity: 0 };
    l.quantity++; lines.set(k, l);
  }

  if (o.collector_fee_grosze && o.collector_fee_unit_grosze) lines.set("fee", { name: COLLECTOR_FEE_LINE, priceGrosze: o.collector_fee_unit_grosze, quantity: o.collector_fee_grosze / o.collector_fee_unit_grosze });
  if (o.shipping_grosze) lines.set("ship", { name: o.delivery === "paczkomat" ? "Dostawa biletów – Paczkomat InPost" : "Dostawa biletów – kurier", priceGrosze: o.shipping_grosze, quantity: 1 });
  const p = provider();
  try {
    const { paymentId, checkoutUrl } = await p.createCheckout({
      orderId: o.id, publicToken: o.public_token, email: o.email, totalGrosze: o.total_grosze, expiresAt: o.expires_at,
      description: `${ev?.title} – zamówienie ${o.id.slice(0, 8).toUpperCase()}`, lines: [...lines.values()],
    });
    await db().from("orders").update({ provider: p.name, provider_payment_id: paymentId }).eq("id", o.id);
    return NextResponse.json({ checkoutUrl, orderToken: o.public_token });
  } catch (e) {
    console.error("Błąd tworzenia płatności", e);
    await db().rpc("mark_order_failed", { p_order_id: o.id, p_status: "cancelled" });
    return NextResponse.json({ error: "PAYMENT_ERROR" }, { status: 502 });
  }
}
