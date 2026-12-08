import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/admin/auth";
import { fail, isId } from "@/lib/admin/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  await db().rpc("expire_stale_orders");
  const [seats, allocs] = await Promise.all([
    db().rpc("admin_seat_state", { p_event_id: id }),
    db().from("allocations").select("id,name,kind,status").eq("event_id", id).neq("status", "released"),
  ]);
  if (seats.error) return fail("DB_ERROR", 500);
  return NextResponse.json({ seats: seats.data, allocations: Object.fromEntries((allocs.data ?? []).map((a) => [a.id, { name: a.name, kind: a.kind }])) }, { headers: { "Cache-Control": "no-store" } });
}
