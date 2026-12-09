import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

const B = z.object({
  sales_open: z.boolean().optional(),
  show_prices: z.boolean().optional(),
  /** kod kategorii → cena w groszach (nowe ceny obowiązują nowe zamówienia; opłacone zostają bez zmian) */
  prices: z.record(z.string().max(20), z.number().int().min(0).max(10_000_00)).optional(),
});

/** Ustawienia koncertu: sprzedaż otwarta/zamknięta, widoczność cen, cennik (tylko administrator). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const { sales_open, show_prices, prices } = p.data;

  const { data: before } = await db().from("events").select("sales_open,show_prices,categories:price_categories(code,price_grosze)").eq("id", id).maybeSingle();
  if (!before) return fail("EVENT_NOT_FOUND", 404);

  if (prices) {
    const known = new Map((before.categories as { code: string; price_grosze: number }[]).map((c) => [c.code, c.price_grosze]));
    for (const [code, price] of Object.entries(prices)) {
      if (!known.has(code)) return fail("INVALID_INPUT");
      if (known.get(code) === price) continue;
      const { error } = await db().from("price_categories").update({ price_grosze: price }).eq("event_id", id).eq("code", code);
      if (error) return fail("DB_ERROR", 500);
    }
  }
  if (sales_open !== undefined || show_prices !== undefined) {
    const { error } = await db().rpc("admin_set_event_flags", { p_event_id: id, p_sales_open: sales_open ?? null, p_show_prices: show_prices ?? null });
    if (error) return rpcFail(error);
  }
  await audit(u, "event_settings", "event", id, { before, after: p.data });
  revalidatePath("/", "layout");
  return ok();
}
