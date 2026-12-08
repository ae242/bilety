import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // [id, poziom, sektor, rząd, numer, x, y, kategoria, wolne(1/0)] – jeden wiersz JSON, bez limitu 1000 wierszy
  const { data, error } = await db().rpc("event_seat_state", { p_event_slug: slug });
  if (error) return NextResponse.json({ error: "DB_ERROR" }, { status: 500 });
  return NextResponse.json({ seats: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
