import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

const B = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), qty: z.number().int().min(1).max(5000) }),
  z.object({ action: z.literal("release"), qty: z.number().int().min(1).max(5000) }),
  z.object({ action: z.literal("sold"), total: z.number().int().min(0).max(5000) }),
]);

/** Przydział biletów nienumerowanych po liczbie (pule bileterii, grupy, blokady). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const d = p.data;
  const { data: a } = await db().from("allocations").select("event_id,kind,status,order_id").eq("id", id).maybeSingle();
  if (!a) return fail("ALLOCATION_NOT_FOUND", 404);
  const confirmedGroup = a.kind === "group" && a.status === "confirmed";
  if (confirmedGroup && u.role !== "admin") return fail("FORBIDDEN", 403);

  let result: unknown;
  if (d.action === "add") {
    const free = await db().rpc("admin_free_ga", { p_event_id: a.event_id, p_qty: d.qty });
    if (free.error) return rpcFail(free.error);
    const r = confirmedGroup
      ? await db().rpc("admin_group_add_seats", { p_allocation_id: id, p_seat_ids: free.data })
      : await db().rpc("admin_allocate_seats", { p_allocation_id: id, p_seat_ids: free.data });
    if (r.error) return rpcFail(r.error);
    result = r.data;
  } else if (d.action === "release") {
    if (confirmedGroup) {
      const { data: rows } = await db().from("event_seats").select("seat_id").eq("allocation_id", id).eq("status", "sold").order("seat_id", { ascending: false }).limit(d.qty);
      const ids = (rows ?? []).map((r) => r.seat_id as number);
      if (ids.length < d.qty) return fail("NO_SEATS");
      const r = await db().rpc("admin_cancel_items", { p_order_id: a.order_id, p_seat_ids: ids, p_status: "cancelled" });
      if (r.error) return rpcFail(r.error);
      result = r.data;
    } else {
      const ids = await db().rpc("admin_alloc_ga", { p_allocation_id: id, p_qty: d.qty, p_sold: false });
      if (ids.error) return rpcFail(ids.error);
      if ((ids.data as number[]).length < d.qty) return fail("NO_SEATS");
      const r = await db().rpc("admin_release_seats", { p_allocation_id: id, p_seat_ids: ids.data });
      if (r.error) return rpcFail(r.error);
      result = r.data;
    }
  } else {
    if (a.kind !== "partner") return fail("INVALID_INPUT");
    const { count } = await db().from("event_seats").select("seat_id", { count: "exact", head: true }).eq("allocation_id", id).eq("ext_sold", true);
    const cur = count ?? 0;
    if (d.total !== cur) {
      const up = d.total > cur;
      const ids = await db().rpc("admin_alloc_ga", { p_allocation_id: id, p_qty: Math.abs(d.total - cur), p_sold: !up });
      if (ids.error) return rpcFail(ids.error);
      if ((ids.data as number[]).length < Math.abs(d.total - cur)) return fail("NO_SEATS");
      const r = await db().rpc("admin_mark_ext_sold", { p_allocation_id: id, p_seat_ids: ids.data, p_sold: up });
      if (r.error) return rpcFail(r.error);
    }
    result = d.total;
  }
  await audit(u, `allocation_ga_${d.action}`, "allocation", id, { ...d, result });
  if (confirmedGroup && a.order_id) await audit(u, d.action === "add" ? "order_add_seats" : "order_cancel_items", "order", a.order_id, { via: "group", qty: "qty" in d ? d.qty : null, result });
  return ok({ result });
}
