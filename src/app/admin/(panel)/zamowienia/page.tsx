import Link from "next/link";
import { adminEvents, listOrders, ORDER_STATUS, SOURCE } from "@/lib/admin/data";
import { zl } from "@/lib/format";
import { currentAdmin } from "@/lib/admin/auth";
import DeleteButton from "@/components/admin/DeleteButton";

export const metadata = { title: "Zamówienia online" };
const fmt = (d: string) => new Date(d).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [me, events, res] = await Promise.all([currentAdmin(), adminEvents(), listOrders({ event: sp.event, status: sp.status, source: sp.source, q: sp.q, page: Number(sp.page) || 1 })]);
  const qs = (page: number) => "?" + new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v) as [string, string][]), page: String(page) }).toString();
  return (
    <>
      <div className="adm-head">
        <div><h1>Zamówienia online</h1><p>{res.total} {res.total === 1 ? "zamówienie" : "zamówień"} pasujących do filtrów.</p></div>
        <a className="btn sm ghost" href={`/api/admin/orders/export${sp.event ? `?event=${sp.event}` : ""}`}>Eksport CSV (miejsca)</a>
      </div>
      <form className="filters" method="get">
        <input type="search" name="q" defaultValue={sp.q} placeholder="Nr zamówienia, e-mail, nazwisko, telefon" aria-label="Szukaj" />
        <select name="event" defaultValue={sp.event ?? ""} aria-label="Koncert"><option value="">Wszystkie koncerty</option>{events.map((e) => <option key={e.slug} value={e.slug}>{e.title}</option>)}</select>
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status"><option value="">Każdy status</option>{Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="source" defaultValue={sp.source ?? ""} aria-label="Źródło"><option value="">Online i grupy</option>{Object.entries(SOURCE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn sm">Filtruj</button>
        {Object.values(sp).some(Boolean) && <Link className="btn sm ghost" href="/admin/zamowienia">Wyczyść</Link>}
      </form>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Nr</th><th>Data</th><th>Klient</th><th>Koncert</th><th className="r">Miejsc</th><th>Status</th><th className="r">Kwota</th><th><span className="sr">Akcje</span></th></tr></thead>
          <tbody>
            {res.rows.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/zamowienia/${o.id}`}>{o.ref}</Link>{o.source !== "online" && <span className="sub">{SOURCE[o.source]}</span>}</td>
                <td>{fmt(o.created_at)}</td>
                <td>{o.full_name}<span className="sub">{o.email}</span></td>
                <td>{events.find((e) => e.slug === o.event.slug)?.title ?? o.event.venue.city}</td>
                <td className="r">{o.items[0]?.count ?? 0}</td>
                <td><span className={`badge b-${o.status}`}>{ORDER_STATUS[o.status] ?? o.status}</span></td>
                <td className="r">{zl(o.total_grosze)}</td>
                <td className="r"><div className="row-actions">
                  <Link className="btn sm ghost" href={`/admin/zamowienia/${o.id}`} aria-label={`${o.status === "paid" ? "Edytuj" : "Otwórz"} zamówienie ${o.ref}`}>{o.status === "paid" ? "Edytuj" : "Otwórz"}</Link>
                  {me?.role === "admin" && (o.status === "expired" || o.status === "cancelled") && <DeleteButton url={`/api/admin/orders/${o.id}`} method="DELETE" what={`zamówienie ${o.ref}`} warning={o.status === "expired" ? "To porzucony koszyk – nie ma biletów ani płatności." : "Anulowane zamówienie zniknie z listy i rozliczeń razem z unieważnionymi biletami. Ślad zostanie w dzienniku zmian."} />}
                </div></td>
              </tr>
            ))}
            {!res.rows.length && <tr><td colSpan={8} className="empty">Brak zamówień.</td></tr>}
          </tbody>
        </table>
      </div>
      {res.pages > 1 && (
        <div className="pager">
          {res.page > 1 && <Link className="btn sm ghost" href={qs(res.page - 1)}>← Nowsze</Link>}
          <span>Strona {res.page} z {res.pages}</span>
          {res.page < res.pages && <Link className="btn sm ghost" href={qs(res.page + 1)}>Starsze →</Link>}
        </div>
      )}
    </>
  );
}
