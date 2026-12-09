import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

const B = z.object({ action: z.enum(["add", "release", "sold", "unsold"]), seatIds: z.array(z.number().int().positive()).min(1).max(3000) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const { action, seatIds } = p.data;

  // Potwierdzona grupa ma już bilety: dodanie wystawia nowe, usunięcie unieważnia (tylko administrator).
  const { data: a } = await db().from("allocations").select("kind,status,order_id").eq("id", id).maybeSingle();
  if (!a) return fail("ALLOCATION_NOT_FOUND", 404);
  if (a.kind === "group" && a.status === "confirmed" && (action === "add" || action === "release")) {
    if (u.role !== "admin") return fail("FORBIDDEN", 403);
    const r = action === "add"
      ? await db().rpc("admin_group_add_seats", { p_allocation_id: id, p_seat_ids: seatIds })
      : await db().rpc("admin_cancel_items", { p_order_id: a.order_id, p_seat_ids: seatIds, p_status: "cancelled" });
    if (r.error) return rpcFail(r.error);
    const count = action === "add" ? r.data : (r.data as { cancelled: number }).cancelled;
    await audit(u, `group_seats_${action}`, "allocation", id, { order_id: a.order_id, seatIds, result: r.data });
    if (a.order_id) await audit(u, action === "add" ? "order_add_seats" : "order_cancel_items", "order", a.order_id, { seatIds, via: "group", result: r.data });
    return ok({ count, confirmed: true });
  }

  const r =
    action === "add" ? await db().rpc("admin_allocate_seats", { p_allocation_id: id, p_seat_ids: seatIds })
    : action === "release" ? await db().rpc("admin_release_seats", { p_allocation_id: id, p_seat_ids: seatIds })
    : await db().rpc("admin_mark_ext_sold", { p_allocation_id: id, p_seat_ids: seatIds, p_sold: action === "sold" });
  if (r.error) return rpcFail(r.error);
  await audit(u, `allocation_seats_${action}`, "allocation", id, { count: r.data, seatIds });
  return ok({ count: r.data });
}
