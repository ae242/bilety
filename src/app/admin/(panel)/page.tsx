import Link from "next/link";
import { db } from "@/lib/db";
import { adminEvents, eventStats, ORDER_STATUS, SOURCE, type Stats } from "@/lib/admin/data";
import { SEAT_STATES } from "@/lib/admin/states";
import { dateLong, time, zl } from "@/lib/format";
import { currentAdmin } from "@/lib/admin/auth";
import EventSettings from "@/components/admin/EventSettings";

export const metadata = { title: "Pulpit" };

const fmt = (d: string) => new Date(d).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function counts(s: Stats): Record<string, number> {
  return { s: s.sold_online, g: s.group_confirmed, go: s.group_option, ps: s.partner_sold, p: s.partner - s.partner_sold, h: s.in_cart, b: s.blocked, a: s.available };
}

export default async function Dashboard() {
  const [events, me] = await Promise.all([adminEvents(), currentAdmin()]);
  const stats = await Promise.all(events.map((e) => eventStats(e.id)));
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
      <div className="adm-head"><div><h1>Pulpit</h1><p>Stan sprzedaży na żywo.</p></div></div>
      {conflicts > 0 && <div className="msg"><b>{conflicts} {conflicts === 1 ? "zamówienie wymaga" : "zamówienia wymagają"} zwrotu</b> – płatność przyszła za miejsca sprzedane już komuś innemu. <Link href="/admin/zamowienia?status=conflict">Pokaż</Link></div>}
      {(expiring as X[] | null)?.length ? <div className="msg">Wstępne rezerwacje grupowe wygasające w ciągu 7 dni: {(expiring as unknown as X[]).map((x, i) => <span key={x.id}>{i ? ", " : ""}<Link href={`/admin/przydzial/${x.id}`}>{x.name}</Link> ({x.event.venue.city}, do {fmt(x.option_until)})</span>)}</div> : null}

      <div className="grid2">
        {events.map((e, i) => {
          const s = stats[i], c = counts(s);
          const sold = s.sold_online + s.group_confirmed + s.partner_sold;
          const maxDay = Math.max(1, ...s.sales_by_day.map((d) => d.tickets));
          return (
            <section key={e.id} className="card">
              <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                <div><h2 style={{ margin: 0 }}>{e.title}</h2><div className="note">{dateLong(e.starts_at)}, {time(e.starts_at)} · {e.venue.name}</div></div>
                <div className="row" style={{ justifyContent: "flex-end" }}>
                  <span className={`badge ${e.sales_open ? "b-paid" : "b-cancelled"}`}>{e.sales_open ? "sprzedaż otwarta" : "sprzedaż zamknięta"}</span>
                  {!e.show_prices && <span className="badge">ceny ukryte</span>}
                </div>
              </div>
              {me?.role === "admin" && <div style={{ margin: "10px 0" }}><EventSettings eventId={e.id} city={e.title} salesOpen={e.sales_open} showPrices={e.show_prices} categories={e.categories} startsAt={e.starts_at} salesFrom={e.sales_from} salesEnd={e.sales_end} priceChangeAt={e.price_change_at} reducedEnabled={e.reduced_enabled} reducedInfo={e.reduced_info} entryNote={e.entry_note} /></div>}
              <div className="meter" role="img" aria-label={`Sprzedane ${sold} z ${s.capacity}`}>
                {SEAT_STATES.map((st) => c[st.key] > 0 && <i key={st.key} title={`${st.label}: ${c[st.key]}`} style={{ width: `${(c[st.key] / s.capacity) * 100}%`, background: st.color }} />)}
              </div>
              <div className="keys">{SEAT_STATES.map((st) => <span key={st.key}><i className="sw" style={{ background: st.color }} />{st.label}: {c[st.key]}</span>)}</div>
              <div className="stats">
                <div className="stat"><b>{sold} / {s.capacity}</b><span>sprzedane ({Math.round((sold / s.capacity) * 100)}%)</span></div>
                <div className="stat"><b>{zl(s.revenue_online)}</b><span>przychód online ({s.orders_paid} zam.)</span></div>
                <div className="stat"><b>{zl(s.revenue_group)}</b><span>grupy (wg rabatów)</span></div>
                <div className="stat"><b>{zl(s.partner_revenue)}</b><span>bileterie (zgłoszone)</span></div>
              </div>
              <table className="tbl" style={{ fontSize: 13.5 }}>
                <thead><tr><th>Kategoria</th><th className="r">Cena</th><th className="r">Sprzedane</th><th className="r">Wolne</th><th className="r">Razem</th></tr></thead>
                <tbody>{s.by_category.map((k) => <tr key={k.code}><td>{k.name}</td><td className="r">{zl(k.price)}</td><td className="r">{k.sold}</td><td className="r">{k.available}</td><td className="r">{k.capacity}</td></tr>)}</tbody>
              </table>
              {s.sales_by_day.length > 0 && <>
                <div className="note" style={{ marginTop: 12 }}>Bilety sprzedane dziennie (30 dni)</div>
                <div className="bars">{s.sales_by_day.map((d) => <i key={d.day} title={`${d.day}: ${d.tickets} bil., ${zl(d.revenue)}`} style={{ height: `${(d.tickets / maxDay) * 100}%` }} />)}</div>
              </>}
              <div className="row" style={{ marginTop: 14 }}>
                {!e.venue.layout.generalAdmission && <Link className="btn sm dark" href={`/admin/sala/${e.slug}`}>Plan sali</Link>}
                <Link className="btn sm ghost" href={`/admin/zamowienia?event=${e.slug}`}>Zamówienia</Link>
                <a className="btn sm ghost" href={`/api/admin/orders/export?event=${e.slug}`}>Eksport CSV</a>
              </div>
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
