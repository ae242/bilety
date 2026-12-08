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
  const r =
    action === "add" ? await db().rpc("admin_allocate_seats", { p_allocation_id: id, p_seat_ids: seatIds })
    : action === "release" ? await db().rpc("admin_release_seats", { p_allocation_id: id, p_seat_ids: seatIds })
    : await db().rpc("admin_mark_ext_sold", { p_allocation_id: id, p_seat_ids: seatIds, p_sold: action === "sold" });
  if (r.error) return rpcFail(r.error);
  await audit(u, `allocation_seats_${action}`, "allocation", id, { count: r.data, seatIds });
  return ok({ count: r.data });
}
