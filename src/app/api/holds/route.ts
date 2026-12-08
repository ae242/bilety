import { NextResponse } from "next/server";
import { z } from "zod";
import { db, dbErrorCode } from "@/lib/db";

const Body = z.object({ slug: z.string().max(100), seatIds: z.array(z.number().int().positive()).min(1).max(50), holdId: z.string().uuid().nullish() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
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
