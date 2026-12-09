import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

type Row = [number, string, string, string, number, number, number, string, number];

/**
 * Stan miejsc. Domyślnie pełny plan: [id, poziom, sektor, rząd, numer, x, y, kategoria, wolne(1/0)].
 * Odświeżanie w przeglądarce używa lekkich wariantów, żeby nie przesyłać całego planu co kilkanaście sekund:
 *   ?view=taken – tylko numery zajętych miejsc,  ?view=count – tylko liczba wolnych i wszystkich.
 * Krótki cache na CDN (kilka sekund) – wielu odwiedzających dostaje tę samą odpowiedź bez wywołania funkcji.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const view = new URL(req.url).searchParams.get("view");
  const { data, error } = await db().rpc("event_seat_state", { p_event_slug: slug });
  if (error) return NextResponse.json({ error: "DB_ERROR" }, { status: 500 });
  const rows = (data ?? []) as Row[];
  const headers = { "Cache-Control": "public, max-age=0, s-maxage=5, stale-while-revalidate=10" };
  if (view === "count") return NextResponse.json({ free: rows.filter((r) => r[8]).length, total: rows.length }, { headers });
  if (view === "taken") return NextResponse.json({ taken: rows.filter((r) => !r[8]).map((r) => r[0]) }, { headers });
  return NextResponse.json({ seats: rows }, { headers });
}
