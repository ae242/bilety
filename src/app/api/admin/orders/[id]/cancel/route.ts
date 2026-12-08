import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

/** Anulowanie / zwrot (tylko administrator). Pieniądze zwraca się w panelu operatora płatności. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = z.object({ status: z.enum(["cancelled", "refunded"]), reason: z.string().trim().max(500).optional() }).safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const { data, error } = await db().rpc("admin_cancel_order", { p_order_id: id, p_status: p.data.status });
  if (error) return rpcFail(error);
  await audit(u, `order_${p.data.status}`, "order", id, { reason: p.data.reason ?? null });
  return ok({ status: data });
}
