import Link from "next/link";
import { adminEvents, listEntries } from "@/lib/admin/data";
import { seatLabel } from "@/lib/format";

export const metadata = { title: "Wejścia" };
export const dynamic = "force-dynamic";
const fmt = (d: string) => new Date(d).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default async function Entries({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const events = await adminEvents();
  // domyślnie najbliższy koncert (dzień po koncercie nadal ten sam)
  const byDate = [...events].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const slug = events.find((e) => e.slug === sp.event)?.slug ?? (byDate.find((e) => new Date(e.starts_at).getTime() > Date.now() - 24 * 3600_000) ?? byDate.at(-1))?.slug;
  const res = slug ? await listEntries(slug) : { rows: [], total: 0 };
  return (
    <>
      <div className="adm-head">
        <div><h1>Wejścia</h1><p>Weszło {res.rows.length} z {res.total} sprzedanych i wystawionych biletów.</p></div>
        {slug && <Link className="btn sm ghost" href={`/admin/wejscia?event=${slug}`} prefetch={false}>Odśwież</Link>}
      </div>
      <form className="filters" method="get">
        <select name="event" defaultValue={slug} key={slug} aria-label="Koncert">{events.map((e) => <option key={e.slug} value={e.slug}>{e.venue.city} – {e.title}</option>)}</select>
        <button className="btn sm">Pokaż</button>
      </form>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Godzina wejścia</th><th>Bilet</th><th>Miejsce</th><th>Zamówienie</th><th>Skanował(a)</th></tr></thead>
          <tbody>
            {res.rows.map((t) => (
              <tr key={t.id}>
                <td>{fmt(t.used_at)}</td>
                <td>{t.code.slice(0, 12).toUpperCase()}</td>
                <td>{seatLabel(t.seat, { admin: true })}</td>
                <td><Link href={`/admin/zamowienia/${t.order.id}`}>{t.order.ref}</Link><span className="sub">{t.order.full_name}</span></td>
                <td>{t.used_by ?? "—"}</td>
              </tr>
            ))}
            {!res.rows.length && <tr><td colSpan={5} className="empty">Nikt jeszcze nie wszedł.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
