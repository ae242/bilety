import Link from "next/link";
import { notFound } from "next/navigation";
import { adminEvents } from "@/lib/admin/data";
import { dateLong, time } from "@/lib/format";
import AdminSeatMap from "@/components/admin/AdminSeatMap";

export const metadata = { title: "Plan sali" };

export default async function HallPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ev = (await adminEvents()).find((e) => e.slug === slug);
  if (!ev) notFound();
  return (
    <>
      <div className="adm-head">
        <div><p><Link href="/admin">← Pulpit</Link></p><h1>Plan sali · {ev.venue.city}</h1><p>{dateLong(ev.starts_at)}, {time(ev.starts_at)} · {ev.venue.name}, {ev.venue.hall}</p></div>
        <div className="row"><Link className="btn sm ghost" href="/admin/grupy">Rezerwacje grupowe</Link><Link className="btn sm ghost" href="/admin/pule">Pule bileterii</Link><Link className="btn sm ghost" href="/admin/blokady">Blokady</Link></div>
      </div>
      {ev.venue.layout.generalAdmission ? <p className="msg">Ten koncert ma bilety nienumerowane – bez planu sali. Pule i blokady ustawiasz liczbą biletów w ich kartach.</p> : <AdminSeatMap eventId={ev.id} levels={ev.venue.layout.levels} seatRadius={ev.venue.layout.seatRadius} categories={ev.categories} />}
    </>
  );
}
