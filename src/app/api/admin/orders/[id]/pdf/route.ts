import { NextResponse } from "next/server";
import { getOrderById } from "@/lib/data";
import { ticketsPdf } from "@/lib/pdf";
import { requireAdminApi } from "@/lib/admin/auth";
import { fail, isId } from "@/lib/admin/api";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const order = await getOrderById(id);
  if (!order || order.status !== "paid") return fail("ORDER_NOT_PAID", 404);
  const pdf = await ticketsPdf(order);
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="bilety-${order.id.slice(0, 8)}.pdf"`, "Cache-Control": "private, no-store" } });
}
