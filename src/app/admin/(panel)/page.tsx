import Link from "next/link";
import { db } from "@/lib/db";
import { adminEvents, eventStats, ORDER_STATUS, SOURCE, type Stats } from "@/lib/admin/data";
import { dateLong, time, zl } from "@/lib/format";
import TrendChart, { type TrendSeries } from "@/components/admin/TrendChart";

export const metadata = { title: "Pulpit" };

const fmt = (d: string) => new Date(d).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

type Daily = { day: string; ch: string; t: number; r: number };
const warsawDay = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(d);
const sold = (s: Stats) => s.sold_online + s.group_confirmed + s.partner_sold;
const revenue = (s: Stats) => s.revenue_online + s.revenue_group + s.partner_revenue;

/** Dni od pierwszej sprzedaży (najpóźniej 30 dni wstecz) do dziś i narastające sumy na każdy dzień. */
function trend(events: { id: string; title: string; venue: { city: string } }[], daily: Daily[][]): { days: string[]; series: TrendSeries[] } {
  const today = warsawDay(new Date());
  const first = daily.flat().map((d) => d.day).sort()[0];
  const start = new Date(((first && first < warsawDay(new Date(Date.now() - 30 * 86400000))) ? first : warsawDay(new Date(Date.now() - 30 * 86400000))) + "T12:00:00Z");
  const days: string[] = [];
  for (let d = start; warsawDay(d) <= today; d = new Date(d.getTime() + 86400000)) days.push(d.toISOString().slice(0, 10));
  const series = events.map((e, i) => {
    const by = new Map<string, { t: number; r: number }>();
    for (const x of daily[i]) { const v = by.get(x.day) ?? { t: 0, r: 0 }; v.t += Number(x.t); v.r += Number(x.r); by.set(x.day, v); }
    let t = 0, r = 0;
    const tickets: number[] = [], rev: number[] = [];
    for (const d of days) { const v = by.get(d); if (v) { t += v.t; r += v.r; } tickets.push(t); rev.push(r); }
    // sprzedaż sprzed początku osi (gdy oś zaczyna się 30 dni temu) – doliczona do pierwszego dnia
    for (const [d, v] of by) if (d < days[0]) { for (let k = 0; k < days.length; k++) { tickets[k] += v.t; rev[k] += v.r; } }
    return { id: e.id, name: `${e.title.includes("Jesse Cook") ? "Cook" : e.title.includes("Restecki") ? "Restek" : e.title} · ${e.venue.city}`, tickets, revenue: rev };
  });
  return { days, series };
}
const lastDays = (d: Daily[], from: number, to: number) => {
  const a = warsawDay(new Date(Date.now() - from * 86400000)), b = warsawDay(new Date(Date.now() - to * 86400000));
  return d.filter((x) => x.day > a && x.day <= b).reduce((t, x) => t + Number(x.t), 0);
};

export default async function Dashboard() {
  const events = await adminEvents();
  const [stats, daily] = await Promise.all([
    Promise.all(events.map((e) => eventStats(e.id))),
    Promise.all(events.map(async (e) => ((await db().rpc("admin_sales_daily", { p_event_id: e.id })).data ?? []) as Daily[])),
  ]);
  const { days, series } = trend(events, daily);
  const anySales = series.some((s) => s.tickets[s.tickets.length - 1] > 0);
  const [{ data: recent }, { data: expiring }] = await Promise.all([
    db().from("orders").select("id,ref,status,source,full_name,total_grosze,created_at,event:events(venue:venues(city))").order("created_at", { ascending: false }).limit(8),
    db().from("allocations").select("id,name,option_until,event:events(venue:venues(city))").eq("kind", "group").eq("status", "active").not("option_until", "is", null)
      .lt("option_until", new Date(Date.now() + 7 * 86400000).toISOString()).order("option_until"),
  ]);
  type R = { id: string; ref: string; status: string; source: string; full_name: string; total_grosze: number; created_at: string; event: { venue: { city: string } } };
  type X = { id: string; name: string; option_until: string; event: { venue: { city: string } } };
  const conflicts = stats.reduce((t, s) => t + s.conflicts, 0);

  return (
    <>
      <div className="adm-head"><div><h1>Pulpit</h1><p>Trend sprzedaży biletów na poszczególne koncerty. Ustawienia koncertów są w zakładce <Link href="/admin/wydarzenia">Wydarzenia</Link>.</p></div></div>
      {conflicts > 0 && <div className="msg"><b>{conflicts} {conflicts === 1 ? "zamówienie wymaga" : "zamówienia wymagają"} zwrotu</b> – płatność przyszła za miejsca sprzedane już komuś innemu. <Link href="/admin/zamowienia?status=conflict">Pokaż</Link></div>}
      {(expiring as X[] | null)?.length ? <div className="msg">Wstępne rezerwacje grupowe wygasające w ciągu 7 dni: {(expiring as unknown as X[]).map((x, i) => <span key={x.id}>{i ? ", " : ""}<Link href={`/admin/przydzial/${x.id}`}>{x.name}</Link> ({x.event.venue.city}, do {fmt(x.option_until)})</span>)}</div> : null}

      <section className="card">
        <h2 style={{ margin: "0 0 10px" }}>Trend sprzedaży</h2>
        {anySales ? <TrendChart days={days} series={series} /> : <p className="note">Wykres pojawi się po pierwszej sprzedaży. Wszystkie kanały razem: online, rezerwacje 24 h, grupy i bileterie.</p>}
        <p className="note" style={{ marginBottom: 0 }}>Narastająco, wszystkie kanały: online (z rezerwacjami 24 h), grupy po rabatach i bileterie wg cennika.</p>
      </section>

      <div className="kpis">
        {events.map((e, i) => {
          const s = stats[i], n = sold(s), w = lastDays(daily[i], 7, 0), pw = lastDays(daily[i], 14, 7);
          const diff = w - pw;
          return (
            <section key={e.id} className="card kpi">
              <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", marginTop: 0 }}>
                <div><h3>{e.title}</h3><div className="note">{dateLong(e.starts_at)}, {time(e.starts_at)} · {e.venue.city}</div></div>
                <span className={`badge ${e.sales_open ? "b-paid" : "b-cancelled"}`}>{e.sales_open ? "sprzedaż otwarta" : "sprzedaż zamknięta"}</span>
              </div>
              <div className="row">
                <div className="k"><b>{n} / {s.capacity}</b><span>sprzedane ({Math.round((n / Math.max(1, s.capacity)) * 100)}%)</span></div>
                <div className="k"><b>{zl(revenue(s))}</b><span>przychód</span></div>
              </div>
              <div className="row">
                <div className="k"><b>{w}</b><span>ostatnie 7 dni {pw || w ? <em className={diff > 0 ? "up" : diff < 0 ? "down" : ""} style={{ fontStyle: "normal" }}>({diff > 0 ? "+" : ""}{diff} vs poprz. 7)</em> : null}</span></div>
                <div className="k"><b>{(s.reserved ?? 0)}</b><span>w rezerwacjach 24 h</span></div>
                <div className="k"><b>{s.available}</b><span>wolnych</span></div>
              </div>
              <div className="row" style={{ marginTop: 12 }}><Link className="btn sm ghost" href={`/admin/wydarzenia#${e.slug}`}>Szczegóły i ustawienia</Link></div>
            </section>
          );
        })}
      </div>

      <h2 style={{ marginTop: 28 }}>Ostatnie zamówienia</h2>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Nr</th><th>Data</th><th>Klient</th><th>Koncert</th><th>Status</th><th className="r">Kwota</th></tr></thead>
          <tbody>
            {((recent ?? []) as unknown as R[]).map((o) => (
              <tr key={o.id}><td><Link href={`/admin/zamowienia/${o.id}`}>{o.ref}</Link></td><td>{fmt(o.created_at)}</td><td>{o.full_name}{o.source !== "online" && <span className="sub">{SOURCE[o.source]}</span>}</td><td>{o.event.venue.city}</td><td><span className={`badge b-${o.status}`}>{ORDER_STATUS[o.status]}</span></td><td className="r">{zl(o.total_grosze)}</td></tr>
            ))}
            {!recent?.length && <tr><td colSpan={6} className="empty">Jeszcze nie ma zamówień.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
