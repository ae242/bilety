import { NextResponse } from "next/server";
import { z } from "zod";
import { db, dbErrorCode } from "@/lib/db";
import { shopOrderById, startShopPayment } from "@/lib/shop";

const Body = z.object({
  items: z.array(z.object({ slug: z.string().max(80), qty: z.number().int().min(1).max(20) })).min(1).max(10),
  email: z.string().trim().email().max(200),
  fullName: z.string().trim().min(3).max(120),
  phone: z.string().trim().min(9).max(30),
  terms: z.literal(true),
  marketing: z.boolean().optional(),
  delivery: z.discriminatedUnion("method", [
    z.object({ method: z.literal("paczkomat"), locker: z.string().trim().min(4).max(12) }),
    z.object({ method: z.literal("kurier"), street: z.string().trim().min(3).max(200), postcode: z.string().trim().regex(/^\d{2}-\d{3}$/), city: z.string().trim().min(2).max(100) }),
  ]),
});

/** Zamówienie płyt: cena i dostawa liczone w bazie, potem płatność w bramce. */
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const b = p.data, d = b.delivery;
  const { data, error } = await db().rpc("create_shop_order", {
    p_items: b.items, p_email: b.email, p_full_name: b.fullName, p_phone: b.phone, p_marketing: !!b.marketing,
    p_method: d.method, p_name: b.fullName, p_ship_phone: b.phone,
    p_street: d.method === "kurier" ? d.street : null, p_postcode: d.method === "kurier" ? d.postcode : null, p_city: d.method === "kurier" ? d.city : null,
    p_locker: d.method === "paczkomat" ? d.locker : null,
  });
  if (error) return NextResponse.json({ error: dbErrorCode(error) }, { status: 409 });
  const o = await shopOrderById((data as { id: string }).id);
  if (!o) return NextResponse.json({ error: "DB_ERROR" }, { status: 500 });
  try {
    return NextResponse.json({ checkoutUrl: await startShopPayment(o), orderToken: o.public_token });
  } catch (e) {
    console.error("Błąd tworzenia płatności (sklep)", e);
    await db().rpc("mark_shop_order_failed", { p_order_id: o.id, p_status: "cancelled" });
    return NextResponse.json({ error: "PAYMENT_ERROR" }, { status: 502 });
  }
}
