import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

const B = z.object({
  /** termin koncertu i otwarcie drzwi (ISO z panelu) */
  starts_at: z.string().datetime({ offset: true }).optional(),
  doors_at: z.string().datetime({ offset: true }).nullable().optional(),
  sales_open: z.boolean().optional(),
  show_prices: z.boolean().optional(),
  /** kod kategorii → cena w groszach (nowe ceny obowiązują nowe zamówienia; opłacone zostają bez zmian) */
  prices: z.record(z.string().max(20), z.number().int().min(0).max(10_000_00)).optional(),
  /** okno sprzedaży online (ISO z panelu; null = bez ograniczenia) */
  sales_from: z.string().datetime({ offset: true }).nullable().optional(),
  sales_end: z.string().datetime({ offset: true }).nullable().optional(),
  /** zaplanowana zmiana cen: termin + nowe ceny kategorii (null = brak zmiany) */
  price_change_at: z.string().datetime({ offset: true }).nullable().optional(),
  next_prices: z.record(z.string().max(20), z.number().int().min(0).max(10_000_00).nullable()).optional(),
  /** bilety ulgowe: włącznik, ceny ulgowe kategorii (null = brak ulgi), kto ma prawo do ulgi */
  reduced_enabled: z.boolean().optional(),
  /** bilety kolekcjonerskie z wysyłką */
  collector_enabled: z.boolean().optional(),
  reduced_prices: z.record(z.string().max(20), z.number().int().min(0).max(10_000_00).nullable()).optional(),
  reduced_info: z.string().trim().max(200).nullable().optional(),
  /** tekst „Przed wejściem” na bilecie (null/pusty = domyślny) */
  entry_note: z.string().trim().max(600).nullable().optional(),
});

/** Ustawienia koncertu: sprzedaż otwarta/zamknięta, widoczność cen, cennik (tylko administrator). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const { collector_enabled, starts_at, doors_at, sales_open, show_prices, prices, sales_from, sales_end, price_change_at, next_prices, reduced_enabled, reduced_prices, reduced_info, entry_note } = p.data;

  const { data: before } = await db().from("events").select("starts_at,doors_at,sales_open,show_prices,sales_from,sales_end,price_change_at,categories:price_categories(code,price_grosze,next_price_grosze)").eq("id", id).maybeSingle();
  if (!before) return fail("EVENT_NOT_FOUND", 404);

  const t = (v: string | null | undefined) => (v ? new Date(v).getTime() : null);
  const startMs = t(starts_at ?? before.starts_at)!;
  const doorsMs = doors_at !== undefined ? t(doors_at) : t(before.doors_at);
  if (doorsMs && doorsMs > startMs) return fail("DOORS_AFTER_START");
  const from = sales_from !== undefined ? t(sales_from) : t(before.sales_from), end = sales_end !== undefined ? t(sales_end) : t(before.sales_end);
  if (from && end && from >= end) return fail("SALES_WINDOW_INVALID");
  if (end && end > startMs + 6 * 3600e3) return fail("SALES_END_AFTER_CONCERT");
  const change = price_change_at !== undefined ? price_change_at : before.price_change_at;
  const nextAny = next_prices ? Object.values(next_prices).some((v) => v != null) : (before.categories as { next_price_grosze: number | null }[]).some((c) => c.next_price_grosze != null);
  if (change && !nextAny) return fail("PRICE_CHANGE_NO_PRICES");
  if (!change && next_prices && Object.values(next_prices).some((v) => v != null)) return fail("PRICE_CHANGE_NO_DATE");
  if (reduced_enabled && reduced_prices && !Object.values(reduced_prices).some((v) => v != null)) return fail("REDUCED_NO_PRICES");

  if (prices) {
    const known = new Map((before.categories as { code: string; price_grosze: number }[]).map((c) => [c.code, c.price_grosze]));
    for (const [code, price] of Object.entries(prices)) {
      if (!known.has(code)) return fail("INVALID_INPUT");
      if (known.get(code) === price) continue;
      const { error } = await db().from("price_categories").update({ price_grosze: price }).eq("event_id", id).eq("code", code);
      if (error) return fail("DB_ERROR", 500);
    }
  }
  if (next_prices) {
    const codes = new Set((before.categories as { code: string }[]).map((c) => c.code));
    for (const [code, price] of Object.entries(next_prices)) {
      if (!codes.has(code)) return fail("INVALID_INPUT");
      const { error } = await db().from("price_categories").update({ next_price_grosze: price }).eq("event_id", id).eq("code", code);
      if (error) return fail("DB_ERROR", 500);
    }
  }
  if (reduced_prices) {
    const codes = new Set((before.categories as { code: string }[]).map((c) => c.code));
    for (const [code, price] of Object.entries(reduced_prices)) {
      if (!codes.has(code)) return fail("INVALID_INPUT");
      const { error } = await db().from("price_categories").update({ reduced_price_grosze: price }).eq("event_id", id).eq("code", code);
      if (error) return fail("DB_ERROR", 500);
    }
  }
  const dates: Record<string, string | boolean | null> = {};
  if (reduced_enabled !== undefined) dates.reduced_enabled = reduced_enabled;
  if (collector_enabled !== undefined) dates.collector_enabled = collector_enabled;
  if (reduced_info !== undefined) dates.reduced_info = reduced_info || null;
  if (entry_note !== undefined) dates.entry_note = entry_note || null;
  if (starts_at !== undefined && t(starts_at) !== t(before.starts_at)) dates.starts_at = starts_at;
  if (doors_at !== undefined) dates.doors_at = doors_at;
  if (sales_from !== undefined) dates.sales_from = sales_from;
  if (sales_end !== undefined) dates.sales_end = sales_end;
  if (price_change_at !== undefined) dates.price_change_at = price_change_at;
  if (Object.keys(dates).length) {
    const { error } = await db().from("events").update(dates).eq("id", id);
    if (error) return fail("DB_ERROR", 500);
  }
  if (sales_open !== undefined || show_prices !== undefined) {
    const { error } = await db().rpc("admin_set_event_flags", { p_event_id: id, p_sales_open: sales_open ?? null, p_show_prices: show_prices ?? null });
    if (error) return rpcFail(error);
  }
  await audit(u, "event_settings", "event", id, { before, after: p.data });
  await db().rpc("apply_price_changes"); // termin z przeszłości – nowa cena od razu
  revalidatePath("/", "layout");
  return ok();
}
