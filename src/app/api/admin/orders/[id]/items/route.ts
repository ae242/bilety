import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getOrderById } from "@/lib/data";
import { emailConfigured, sendTicketsEmail } from "@/lib/email";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

export const runtime = "nodejs";

const Seat = z.number().int().positive();
const B = z.discriminatedUnion("action", [
  z.object({ action: z.literal("move"), from: Seat, to: Seat, reprice: z.boolean().default(false), sendEmail: z.boolean().default(false) }),
  z.object({ action: z.literal("cancel"), seatIds: z.array(Seat).min(1).max(10), status: z.enum(["cancelled", "refunded"]).default("cancelled"), reason: z.string().trim().max(500).optional(), sendEmail: z.boolean().default(false) }),
]);

/** Wyślij poprawione bilety klientowi (gdy zamówienie wciąż ma bilety i e-mail jest skonfigurowany). */
async function resend(id: string): Promise<{ emailed: boolean; emailError: string | null }> {
  if (!emailConfigured()) return { emailed: false, emailError: "EMAIL_NOT_CONFIGURED" };
  try {
    const order = await getOrderById(id);
    if (!order || order.status !== "paid") return { emailed: false, emailError: null };
    await sendTicketsEmail(order);
    await db().from("orders").update({ emailed_at: new Date().toISOString() }).eq("id", id);
    return { emailed: true, emailError: null };
  } catch (e) {
    return { emailed: false, emailError: (e as Error).message.slice(0, 200) };
  }
}

/**
 * Zmiany pozycji opłaconego zamówienia:
 * - move: przeniesienie biletu na inne wolne miejsce (obsługa); przeliczenie ceny tylko administrator,
 * - cancel: anulowanie wybranych biletów (administrator).
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const d = p.data;
  if ((d.action === "cancel" || (d.action === "move" && d.reprice)) && u.role !== "admin") return fail("FORBIDDEN", 403);

  if (d.action === "move") {
    const { data, error } = await db().rpc("admin_move_seat", { p_order_id: id, p_from: d.from, p_to: d.to, p_reprice: d.reprice });
    if (error) return rpcFail(error);
    await audit(u, "order_move_seat", "order", id, { from: d.from, to: d.to, reprice: d.reprice, ...(data as object) });
    const mail = d.sendEmail ? await resend(id) : { emailed: false, emailError: null };
    return ok({ ...(data as object), ...mail });
  }

  const { data, error } = await db().rpc("admin_cancel_items", { p_order_id: id, p_seat_ids: d.seatIds, p_status: d.status });
  if (error) return rpcFail(error);
  await audit(u, "order_cancel_items", "order", id, { seatIds: d.seatIds, status: d.status, reason: d.reason ?? null, ...(data as object) });
  const left = (data as { left: number }).left;
  const mail = d.sendEmail && left > 0 ? await resend(id) : { emailed: false, emailError: null };
  return ok({ ...(data as object), ...mail });
}
