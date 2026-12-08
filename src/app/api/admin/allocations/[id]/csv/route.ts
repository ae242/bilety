import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/auth";
import { csv, fail, isId } from "@/lib/admin/api";
import { allocationSeats, getAllocation } from "@/lib/admin/data";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const a = await getAllocation(id);
  if (!a) return fail("ALLOCATION_NOT_FOUND", 404);
  const seats = await allocationSeats(id);
  const rows: unknown[][] = [["Koncert", "Sektor", "Rząd", "Miejsce", "Kategoria", "Cena (zł)", "Status"]];
  for (const s of seats) rows.push([`${a.event_city} ${a.event_starts_at.slice(0, 10)}`, s.seat.section, s.seat.row_label, s.seat.number, s.cat.name, (s.cat.price_grosze / 100).toFixed(2).replace(".", ","), s.ext_sold ? "sprzedane przez bileterię" : s.status === "sold" ? "bilet wystawiony" : "w puli"]);
  const slug = a.name.normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "przydzial";
  return csv(rows, `${slug}-${a.event_slug}.csv`);
}
