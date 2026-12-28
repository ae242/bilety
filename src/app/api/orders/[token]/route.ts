import { NextResponse } from "next/server";
import { getOrderByToken } from "@/lib/data";
import { syncPayment } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let order = await getOrderByToken(token);
  if (!order) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  // Gdy webhook jeszcze nie dotarł (albo nie działa lokalnie), sprawdzamy płatność bezpośrednio w bramce.
  if (order.status === "pending" && order.provider && order.provider_payment_id) {
    try { await syncPayment(order.provider, order.provider_payment_id); order = (await getOrderByToken(token))!; } catch (e) { console.error(e); }
  }
  return NextResponse.json({
    status: order.status,
    paidAt: order.paid_at ?? null,
    total: order.total_grosze,
    items: order.items.map((i) => ({ ...i.seat, category: i.ticket_type === "reduced" ? `${i.category_name} · bilet ulgowy` : i.category_name, price: i.price_grosze })),
    tickets: order.tickets.filter((t) => t.status !== "void").length,
    delivery: order.delivery ?? "email",
    collectorFee: order.collector_fee_grosze ?? 0,
    shipped: !!order.shipped_at, tracking: order.tracking_no ?? null,
  }, { headers: { "Cache-Control": "no-store" } });
}
