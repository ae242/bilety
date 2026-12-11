import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isOpen, reservationByToken } from "@/lib/reservations";
import { dateLong, seatLabel, time, zl } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Twoja rezerwacja", robots: { index: false, follow: false } };

const until = (d: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

/** Strona z linku w mailu: rezerwacja 24 h założona przez obsługę i przycisk płatności. */
export default async function ReservationPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ e?: string }> }) {
  const [{ token }, { e }] = await Promise.all([params, searchParams]);
  const r = await reservationByToken(token);
  if (!r) notFound();
  const open = isOpen(r);
  return (
    <main className="wrap" style={{ maxWidth: 760 }}>
      <h1>Rezerwacja {r.ref}</h1>
      <p className="muted">{r.event.title} · {dateLong(r.event.starts_at)}, {time(r.event.starts_at)} · {r.event.venue.name}</p>

      {r.status === "paid" ? (
        <div className="card"><p><b>Rezerwacja jest opłacona.</b> Bilety wysłaliśmy na {r.email}.</p><Link className="btn" href={`/zamowienie/${r.public_token}`}>Pobierz bilety</Link></div>
      ) : open ? (
        <div className="card">
          <p style={{ marginTop: 0 }}>{r.full_name}, te miejsca czekają na Ciebie do <b>{until(r.expires_at)}</b>. Po płatności od razu dostaniesz bilety PDF mailem.</p>
          <table className="tbl" style={{ width: "100%" }}>
            <tbody>
              {r.items.map((i) => <tr key={i.seat_id}><td>{seatLabel(i.seat)}<br /><small className="muted">{i.category_name}</small></td><td style={{ textAlign: "right" }}>{zl(i.price_grosze)}</td></tr>)}
              <tr><td><b>Do zapłaty</b></td><td style={{ textAlign: "right" }}><b>{zl(r.total_grosze)}</b></td></tr>
            </tbody>
          </table>
          {e && <p role="alert" style={{ color: "var(--err, #c92a2a)" }}>Nie udało się otworzyć płatności. Spróbuj jeszcze raz za chwilę.</p>}
          <form method="post" action={`/api/rezerwacja/${r.public_token}`} style={{ marginTop: 16 }}>
            <button className="btn" type="submit">Zapłać {zl(r.total_grosze)}</button>
          </form>
          <p className="muted small" style={{ marginBottom: 0 }}>Płacąc, akceptujesz <Link href="/regulamin">regulamin sprzedaży</Link>. Płatność obsługuje bezpieczna bramka (BLIK, karta, przelew).</p>
        </div>
      ) : (
        <div className="card"><p style={{ margin: 0 }}><b>Ta rezerwacja wygasła</b>{r.status === "cancelled" ? " albo została anulowana" : ""}. Miejsca wróciły do sprzedaży. <Link href={`/${r.event.slug}`}>Sprawdź dostępne bilety</Link> albo napisz do nas.</p></div>
      )}
    </main>
  );
}
