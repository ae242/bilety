import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getOrderById } from "@/lib/data";
import { emailConfigured, sendTicketsEmail } from "@/lib/email";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok } from "@/lib/admin/api";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = z.object({ to: z.string().trim().toLowerCase().email().max(200).nullish() }).safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  if (!emailConfigured()) return fail("EMAIL_NOT_CONFIGURED", 503);
  const order = await getOrderById(id);
  if (!order) return fail("ORDER_NOT_FOUND", 404);
  if (order.status !== "paid") return fail("ORDER_NOT_PAID", 409);
  try { await sendTicketsEmail(order, p.data.to ?? undefined); } catch (e) { return fail((e as Error).message.slice(0, 200), 502); }
  await db().from("orders").update({ emailed_at: new Date().toISOString() }).eq("id", id);
  await audit(u, "order_resend", "order", id, { to: p.data.to ?? order.email });
  return ok();
}
