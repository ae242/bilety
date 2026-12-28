import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";
import { AllocationPatch } from "@/lib/admin/schemas";

type P = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: P) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const raw = await body(req);
  const p = AllocationPatch.safeParse(raw);
  if (!p.success || !raw || typeof raw !== "object") return fail("INVALID_INPUT");
  // Tylko pola obecne w żądaniu – pozostałe zostają bez zmian.
  const sent = Object.fromEntries(Object.entries(p.data).filter(([k]) => k in raw)) as typeof p.data;
  const { discount_pct, ...rest } = sent;
  const { data: before } = await db().from("allocations").select("kind,status,discount_pct,order_id").eq("id", id).maybeSingle();
  if (!before) return fail("ALLOCATION_NOT_FOUND", 404);
  // po wystawieniu biletów rodzaju biletu i adresu nie zmienia się w przydziale
  if (before.status === "confirmed") for (const k of ["delivery", "ship_street", "ship_postcode", "ship_city", "ship_locker"] as const) delete rest[k];
  const { error } = await db().from("allocations").update({ ...rest, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return fail("DB_ERROR", 500);
  // Rabat grupy przez bazę: po potwierdzeniu przelicza ceny biletów w zamówieniu (tylko administrator).
  let total: number | null = null;
  if (discount_pct !== undefined && before.kind === "group" && Number(before.discount_pct) !== discount_pct) {
    if (before.status === "confirmed" && u.role !== "admin") return fail("FORBIDDEN", 403);
    const r = await db().rpc("admin_group_set_discount", { p_allocation_id: id, p_pct: discount_pct });
    if (r.error) return rpcFail(r.error);
    total = r.data as number | null;
    if (before.order_id && total != null) await audit(u, "order_reprice", "order", before.order_id, { discount_pct, total });
  }
  await audit(u, "allocation_update", "allocation", id, sent);
  return ok({ total });
}

/** Zamyka przydział: wszystkie miejsca (poza sprzedanymi przez bileterię) wracają do sprzedaży online. */
export async function DELETE(req: Request, { params }: P) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const { data, error } = await db().rpc("admin_release_seats", { p_allocation_id: id, p_seat_ids: null });
  if (error) return rpcFail(error);
  await audit(u, "allocation_close", "allocation", id, { released: data });
  return ok({ released: data });
}
