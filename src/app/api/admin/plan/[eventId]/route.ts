import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const B = z.object({
  salesStart: Day.nullable(),
  rows: z.array(z.object({ date: Day, tickets: z.number().int().min(0).max(100000), revenue_grosze: z.number().int().min(0).max(1e11), note: z.string().trim().max(200).nullish() })).max(120),
}).refine((b) => new Set(b.rows.map((r) => r.date)).size === b.rows.length, "duplicate dates");

/** Zapis planu sprzedaży koncertu (tylko administrator). */
export async function PUT(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { eventId } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(eventId) || !p.success) return fail("INVALID_INPUT");
  const { data, error } = await db().rpc("admin_save_plan", { p_event_id: eventId, p_sales_start: p.data.salesStart, p_rows: p.data.rows });
  if (error) return rpcFail(error);
  await audit(u, "plan_save", "event", eventId, { rows: data, sales_start: p.data.salesStart, target: p.data.rows.at(-1) ?? null });
  return ok({ rows: data });
}
