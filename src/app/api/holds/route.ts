import { NextResponse } from "next/server";
import { z } from "zod";
import { db, dbErrorCode } from "@/lib/db";

const Body = z.object({ slug: z.string().max(100), seatIds: z.array(z.number().int().positive()).min(1).max(50), holdId: z.string().uuid().nullish() });
// Bilety nienumerowane: sama liczba, wolne sztuki wybiera baza.
const GaBody = z.object({ slug: z.string().max(100), quantity: z.number().int().min(1).max(50), holdId: z.string().uuid().nullish() });

export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  const ga = GaBody.safeParse(raw);
  if (ga.success) {
    const { data, error } = await db().rpc("hold_ga", { p_event_slug: ga.data.slug, p_qty: ga.data.quantity, p_hold_id: ga.data.holdId ?? null });
    if (error) return NextResponse.json({ error: dbErrorCode(error) }, { status: 409 });
    type GaRow = { hold_id: string; expires_at: string; seat_ids: number[] };
    const row = (Array.isArray(data) ? data[0] : data) as GaRow | undefined;
    if (!row) return NextResponse.json({ error: "SEATS_UNAVAILABLE" }, { status: 409 });
    return NextResponse.json({ holdId: row.hold_id, expiresAt: row.expires_at, seatIds: row.seat_ids });
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const { slug, seatIds, holdId } = parsed.data;
  const { data, error } = await db().rpc("hold_seats", { p_event_slug: slug, p_seat_ids: seatIds, p_hold_id: holdId ?? null });
  if (error) return NextResponse.json({ error: dbErrorCode(error) }, { status: 409 });
  const row = (data as { hold_id: string; expires_at: string }[])[0];
  return NextResponse.json({ holdId: row.hold_id, expiresAt: row.expires_at });
}

export async function DELETE(req: Request) {
  const parsed = z.object({ holdId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  await db().rpc("release_hold", { p_hold_id: parsed.data.holdId });
  return NextResponse.json({ ok: true });
}
