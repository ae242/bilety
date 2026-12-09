import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { fail, isId, ok, rpcFail } from "@/lib/admin/api";

/** Trwałe usunięcie przydziału bez sprzedaży (tylko administrator). Miejsca wracają do sprzedaży online. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const { data: before } = await db().from("allocations").select("kind,name,event_id,status").eq("id", id).maybeSingle();
  if (!before) return fail("ALLOCATION_NOT_FOUND", 404);
  const { data, error } = await db().rpc("admin_delete_allocation", { p_allocation_id: id });
  if (error) return rpcFail(error);
  await audit(u, "allocation_delete", "allocation", id, { ...before, released: data });
  return ok({ released: data, kind: before.kind });
}
