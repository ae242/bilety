import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, ok, rpcFail } from "@/lib/admin/api";
import { db } from "@/lib/db";
import { provider } from "@/lib/payments";
import { RESERVATION_HOURS, reservationById, reservationLink, sendReservationEmail } from "@/lib/reservations";

export const runtime = "nodejs";

const Id = z.string().uuid();
const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"), eventId: Id,
    seatIds: z.array(z.number().int().positive()).max(50).optional(), qty: z.number().int().min(1).max(50).optional(),
    email: z.string().trim().email().max(200), fullName: z.string().trim().min(3).max(120),
    phone: z.string().trim().max(30).optional(), note: z.string().trim().max(1000).optional(), send: z.boolean().default(true),
    /** bilet kolekcjonerski z wysyłką (koszt dostawy doliczany do płatności) */
    delivery: z.discriminatedUnion("method", [
      z.object({ method: z.literal("email") }),
      z.object({ method: z.literal("paczkomat"), locker: z.string().trim().min(4).max(12) }),
      z.object({ method: z.literal("kurier"), street: z.string().trim().min(3).max(200), postcode: z.string().trim().regex(/^\d{2}-\d{3}$/), city: z.string().trim().min(2).max(100) }),
    ]).optional(),
  }),
  z.object({ action: z.literal("resend"), id: Id }),
  z.object({ action: z.literal("extend"), id: Id }),
  z.object({ action: z.literal("cancel"), id: Id }),
]);

/** Rezerwacje 24 h: założenie (z mailem do klienta), ponowna wysyłka linku, przedłużenie, anulowanie. */
export async function POST(req: Request) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const p = Body.safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const b = p.data;

  if (b.action === "create") {
    const { data, error } = await db().rpc("admin_create_reservation", {
      p_event_id: b.eventId, p_seat_ids: b.seatIds ?? null, p_qty: b.qty ?? null, p_email: b.email, p_full_name: b.fullName,
      p_phone: b.phone ?? null, p_note: b.note ?? null, p_admin: u.id, p_hours: RESERVATION_HOURS,
    });
    if (error) return rpcFail(error);
    const id = (data as { id: string }).id;
    if (b.delivery && b.delivery.method !== "email") {
      const d = b.delivery;
      const { error: de } = await db().rpc("set_order_delivery", {
        p_order_id: id, p_method: d.method, p_name: b.fullName, p_phone: b.phone ?? "",
        p_street: d.method === "kurier" ? d.street : null, p_postcode: d.method === "kurier" ? d.postcode : null, p_city: d.method === "kurier" ? d.city : null,
        p_locker: d.method === "paczkomat" ? d.locker : null, p_staff: true,
      });
      if (de) { await db().rpc("mark_order_failed", { p_order_id: id, p_status: "cancelled" }); return rpcFail(de); }
    }
    const r = (await reservationById(id))!;
    let emailed = false, emailError: string | null = null;
    if (b.send) { try { await sendReservationEmail(r, "new"); emailed = true; } catch (e) { emailError = (e as Error).message; } }
    await audit(u, "reservation_create", "order", id, { email: r.email, seats: r.items.length, total: r.total_grosze, emailed, delivery: b.delivery?.method ?? "email" });
    return ok({ id, link: reservationLink(r), emailed, emailError });
  }

  const r = await reservationById(b.id);
  if (!r) return fail("ORDER_NOT_FOUND", 404);

  if (b.action === "resend") {
    if (r.status !== "pending" || new Date(r.expires_at) < new Date()) return fail("RESERVATION_CLOSED", 409);
    try { await sendReservationEmail(r, "resend"); } catch (e) { return fail((e as Error).message === "EMAIL_NOT_CONFIGURED" ? "EMAIL_NOT_CONFIGURED" : "EMAIL_FAILED", 502); }
    await audit(u, "reservation_resend", "order", r.id, { email: r.email });
    return ok();
  }

  if (b.action === "extend") {
    const { data, error } = await db().rpc("admin_extend_reservation", { p_order_id: r.id, p_hours: RESERVATION_HOURS });
    if (error) return rpcFail(error);
    const fresh = (await reservationById(r.id))!;
    let emailed = true;
    try { await sendReservationEmail(fresh, "extended"); } catch { emailed = false; }
    await audit(u, "reservation_extend", "order", r.id, { until: data, emailed });
    return ok({ expiresAt: data, emailed });
  }

  // cancel
  if (r.status !== "pending") return fail("RESERVATION_CLOSED", 409);
  if (r.provider_payment_id) await provider(r.provider).cancel?.(r.provider_payment_id);
  const { error } = await db().rpc("mark_order_failed", { p_order_id: r.id, p_status: "cancelled" });
  if (error) return rpcFail(error);
  await audit(u, "reservation_cancel", "order", r.id, { email: r.email });
  return ok();
}
