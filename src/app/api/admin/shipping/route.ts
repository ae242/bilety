import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, ok, rpcFail } from "@/lib/admin/api";
import { getOrderById } from "@/lib/data";
import { sendTicketsShippedEmail } from "@/lib/email";
import { sendShopEmail, shopOrderById } from "@/lib/shop";

export const runtime = "nodejs";

const B = z.object({
  kind: z.enum(["tickets", "shop"]), id: z.string().uuid(),
  shipped: z.boolean(), tracking: z.string().trim().max(60).optional(), notify: z.boolean().default(true),
});

/** Wysyłka: oznaczenie paczki jako nadanej (z numerem przesyłki i mailem do klienta) albo cofnięcie oznaczenia. */
export async function POST(req: Request) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const p = B.safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const { kind, id, shipped, tracking, notify } = p.data;
  const { error } = await db().rpc("admin_mark_shipped", { p_kind: kind, p_order_id: id, p_tracking: tracking ?? null, p_shipped: shipped });
  if (error) return rpcFail(error);
  let emailed = false, emailError: string | null = null;
  if (shipped && notify) {
    try {
      if (kind === "tickets") { const o = await getOrderById(id); if (o && o.delivery !== "odbior") { await sendTicketsShippedEmail(o); emailed = true; } } // odbiór osobisty: bez maila o przesyłce
      else { const o = await shopOrderById(id); if (o) await sendShopEmail(o, "shipped"); emailed = true; }
    } catch (e) { emailError = (e as Error).message; }
  }
  await audit(u, shipped ? "shipment_sent" : "shipment_undo", kind === "tickets" ? "order" : "shop_order", id, { tracking, emailed });
  return ok({ emailed, emailError });
}
