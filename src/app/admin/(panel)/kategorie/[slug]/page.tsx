import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/admin/auth";
import { adminEvents } from "@/lib/admin/data";
import { db } from "@/lib/db";
import { dateLong, time } from "@/lib/format";
import AdminSeatMap from "@/components/admin/AdminSeatMap";
import CategoryEditor from "@/components/admin/CategoryEditor";

export const metadata = { title: "Kategorie cen" };
export const dynamic = "force-dynamic";

export default async function CategoriesPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdminPage("admin");
  const { slug } = await params;
  const ev = (await adminEvents()).find((e) => e.slug === slug);
  if (!ev) notFound();
  const { data: cats } = await db().from("price_categories").select("id,code,name,description,color,price_grosze,sort").eq("event_id", ev.id).order("sort");
  // Liczba miejsc w kategorii: count po stronie bazy (bez limitu 1000 wierszy na zapytanie).
  const count = new Map<number, number>(await Promise.all((cats ?? []).map(async (c) => {
    const { count: n } = await db().from("event_seats").select("seat_id", { count: "exact", head: true }).eq("event_id", ev.id).eq("category_id", c.id);
    return [c.id, n ?? 0] as [number, number];
  })));
  const list = (cats ?? []).map((c) => ({ code: c.code, name: c.name, description: c.description, color: c.color, price_grosze: c.price_grosze, seats: count.get(c.id) ?? 0 }));
  const ga = !!ev.venue.layout.generalAdmission;
  return (
    <>
      <div className="adm-head">
        <div><p><Link href="/admin/wydarzenia">← Wydarzenia</Link></p><h1>Kategorie cen · {ev.venue.city}</h1><p>{ev.title} · {dateLong(ev.starts_at)}, {time(ev.starts_at)} · {ev.venue.name}, {ev.venue.hall}</p></div>
      </div>
      <h2 className="adm-h2">1. Kategorie i ceny</h2>
      <CategoryEditor eventId={ev.id} categories={list} />
      {ga ? <p className="msg">Ten koncert ma bilety nienumerowane – wszystkie wejściówki należą do jednej puli, więc nie ma planu do przypisywania stref.</p> : <>
        <h2 className="adm-h2" style={{ marginTop: 28 }}>2. Strefy na planie sali</h2>
        <p className="note">Zaznacz miejsca (kliknięciem albo przeciągając prostokąt), wybierz kategorię i kliknij „Przypisz”. Sprzedane miejsca i te w zamówieniach zachowują swoją kategorię i cenę.</p>
        <AdminSeatMap eventId={ev.id} levels={ev.venue.layout.levels} seatRadius={ev.venue.layout.seatRadius} categories={list} assign />
      </>}
    </>
  );
}
