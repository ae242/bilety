import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";
import { AllocationFields } from "@/lib/admin/schemas";

type P = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: P) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const p = AllocationFields.partial().safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const { error } = await db().from("allocations").update({ ...p.data, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return fail("DB_ERROR", 500);
  await audit(u, "allocation_update", "allocation", id, p.data);
  return ok();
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
