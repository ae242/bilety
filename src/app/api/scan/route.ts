import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { scannerName } from "@/lib/scanner";

export async function POST(req: Request) {
  const who = await scannerName();
  if (!who) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const p = z.object({ code: z.string().trim().min(1).max(200), eventSlug: z.string().max(100) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const code = p.data.code.toLowerCase();
  const { data, error } = await db().rpc("scan_ticket", { p_code: code, p_event_slug: p.data.eventSlug, p_scanned_by: who });
  if (error) return NextResponse.json({ error: "DB_ERROR" }, { status: 500 });
  const row = (data as Record<string, unknown>[])[0];
  // bilet ulgowy – obsługa wejścia sprawdza uprawnienie
  if (row && (row.result === "ok" || row.result === "used")) {
    const { data: t } = await db().from("tickets").select("order_id,seat_id").eq("code", code).maybeSingle();
    if (t) {
      const { data: it } = await db().from("order_items").select("ticket_type").eq("order_id", t.order_id).eq("seat_id", t.seat_id).maybeSingle();
      row.reduced = it?.ticket_type === "reduced";
    }
  }
  return NextResponse.json(row);
}
