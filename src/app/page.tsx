import Link from "next/link";
import { getEvents } from "@/lib/data";
import { dateLong, time, zl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const events = await getEvents();
  return (
    <main className="wrap">
      <h1>Jesse Cook w Polsce</h1>
      <p className="muted" style={{ maxWidth: 640 }}>Wybierz koncert, a potem miejsce na planie sali. Bilety PDF z kodem QR dostaniesz e-mailem zaraz po płatności.</p>
      <div className="events">
        {events.map((e) => (
          <Link key={e.slug} href={`/${e.slug}`} className="ev">
            <div className="city">{e.venue.city}</div>
            <div className="when">{dateLong(e.starts_at)}, {time(e.starts_at)}</div>
            <div className="where">{e.venue.name} · {e.venue.hall}</div>
            <div className="from">od {zl(Math.min(...e.categories.map((c) => c.price_grosze)))}</div>
          </Link>
        ))}
      </div>
    </main>
  );
}
