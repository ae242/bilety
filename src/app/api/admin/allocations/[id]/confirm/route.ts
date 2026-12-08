import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getOrderById } from "@/lib/data";
import { emailConfigured, sendTicketsEmail } from "@/lib/email";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

export const runtime = "nodejs";

/** Potwierdza rezerwację grupową: wystawia bilety i (opcjonalnie) wysyła je e-mailem osobie kontaktowej. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = z.object({ sendEmail: z.boolean().default(true) }).safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const { data: orderId, error } = await db().rpc("admin_confirm_group", { p_allocation_id: id });
  if (error) return rpcFail(error);
  await audit(u, "group_confirm", "allocation", id, { order_id: orderId });
  let emailed = false, emailError: string | null = null;
  if (p.data.sendEmail) {
    if (!emailConfigured()) emailError = "EMAIL_NOT_CONFIGURED";
    else {
      try {
        const order = await getOrderById(orderId as string);
        if (order) { await sendTicketsEmail(order); emailed = true; await db().from("orders").update({ emailed_at: new Date().toISOString() }).eq("id", orderId); }
      } catch (e) { emailError = (e as Error).message; }
    }
  }
  return ok({ orderId, emailed, emailError });
}
