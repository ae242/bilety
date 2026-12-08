import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { csv } from "@/lib/admin/api";
import { ORDER_STATUS, SOURCE } from "@/lib/admin/data";

/** Eksport sprzedanych biletów (jeden wiersz = jedno miejsce) do CSV. */
export async function GET(req: Request) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const ev = new URL(req.url).searchParams.get("event") ?? "";
  const rows: unknown[][] = [["Zamówienie", "Data", "Status", "Źródło", "Koncert", "Imię i nazwisko", "E-mail", "Telefon", "Zgoda marketingowa", "Sektor", "Rząd", "Miejsce", "Kategoria", "Cena (zł)"]];
  for (let from = 0; ; from += 1000) {
    let q = db().from("orders")
      .select("ref,created_at,status,source,full_name,email,phone,marketing_consent,event:events!inner(slug,venue:venues(city)),items:order_items(category_name,price_grosze,seat:seats(section,row_label,number))")
      .in("status", ["paid", "conflict", "refunded", "cancelled"]).order("created_at").range(from, from + 999);
    if (ev) q = q.eq("event.slug", ev);
    const { data, error } = await q;
    if (error) return NextResponse.json({ error: "DB_ERROR" }, { status: 500 });
    type R = { ref: string; created_at: string; status: string; source: string; full_name: string; email: string; phone: string | null; marketing_consent: boolean; event: { venue: { city: string } }; items: { category_name: string; price_grosze: number; seat: { section: string; row_label: string; number: number } }[] };
    for (const o of data as unknown as R[]) for (const i of o.items)
      rows.push([o.ref, new Date(o.created_at).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" }), ORDER_STATUS[o.status] ?? o.status, SOURCE[o.source] ?? o.source, o.event.venue.city, o.full_name, o.email, o.phone ?? "", o.marketing_consent ? "tak" : "nie", i.seat.section, i.seat.row_label, i.seat.number, i.category_name, (i.price_grosze / 100).toFixed(2).replace(".", ",")]);
    if (!data || data.length < 1000) break;
  }
  await audit(u, "orders_export", "event", ev || "all", { rows: rows.length - 1 });
  return csv(rows, `sprzedaz-${ev || "wszystkie"}-${new Date().toISOString().slice(0, 10)}.csv`);
}
