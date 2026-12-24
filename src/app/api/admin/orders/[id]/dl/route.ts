import { NextResponse } from "next/server";
import { getOrderById } from "@/lib/data";
import { collectorTicketsPdf } from "@/lib/pdf";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { fail, isId } from "@/lib/admin/api";

export const runtime = "nodejs";

/** Bilety kolekcjonerskie do druku w formacie DL; ?blank=1 – tylko kod QR i miejsce, do druku na gotowym blankiecie. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const order = await getOrderById(id);
  if (!order || order.status !== "paid") return fail("ORDER_NOT_PAID", 404);
  const blank = new URL(req.url).searchParams.get("blank") === "1";
  const pdf = await collectorTicketsPdf(order, { blank });
  await db().from("orders").update({ printed_at: new Date().toISOString() }).eq("id", id);
  await audit(u, "collector_print", "order", id, { blank, tickets: order.tickets.filter((t) => t.status !== "void").length });
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="bilety-DL-${order.id.slice(0, 8)}.pdf"`, "Cache-Control": "private, no-store" } });
}
