import Link from "next/link";
import { adminEvents, eventStats, type Stats } from "@/lib/admin/data";
import { SEAT_STATES } from "@/lib/admin/states";
import { dateLong, time, zl } from "@/lib/format";
import { currentAdmin } from "@/lib/admin/auth";
import EventSettings from "@/components/admin/EventSettings";
import CollectorToggle from "@/components/admin/CollectorToggle";

export const metadata = { title: "Wydarzenia" };

function counts(s: Stats): Record<string, number> {
  return { s: s.sold_online, g: s.group_confirmed, go: s.group_option, ps: s.partner_sold, p: s.partner - s.partner_sold, r: s.reserved ?? 0, h: s.in_cart, b: s.blocked, a: s.available };
}

/** Koncerty: ustawienia sprzedaży, stan miejsc, kategorie cen i skróty do planu sali i zamówień. */
export default async function EventsPage() {
  const [events, me] = await Promise.all([adminEvents(), currentAdmin()]);
  const stats = await Promise.all(events.map((e) => eventStats(e.id)));
  return (
    <>
      <div className="adm-head"><div><h1>Wydarzenia</h1><p>Ustawienia sprzedaży i stan miejsc każdego koncertu.</p></div></div>
      <nav className="row" aria-label="Koncerty" style={{ gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {events.map((e) => <a key={e.id} className="btn sm ghost" href={`#${e.slug}`}>{e.title} · {new Date(e.starts_at).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" })}</a>)}
      </nav>
      <div className="grid2">
        {events.map((e, i) => {
          const s = stats[i], c = counts(s);
          const sold = s.sold_online + s.group_confirmed + s.partner_sold;
          const maxDay = Math.max(1, ...s.sales_by_day.map((d) => d.tickets));
          return (
            <section key={e.id} id={e.slug} className="card">
              <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                <div><h2 style={{ margin: 0 }}>{e.title}</h2><div className="note">{dateLong(e.starts_at)}, {time(e.starts_at)} · {e.venue.name}</div></div>
                <div className="row" style={{ justifyContent: "flex-end" }}>
                  <span className={`badge ${e.sales_open ? "b-paid" : "b-cancelled"}`}>{e.sales_open ? "sprzedaż otwarta" : "sprzedaż zamknięta"}</span>
                  {!e.show_prices && <span className="badge">ceny ukryte</span>}
                </div>
              </div>
              {me?.role === "admin" && <div style={{ margin: "10px 0" }}><EventSettings eventId={e.id} city={e.title} salesOpen={e.sales_open} showPrices={e.show_prices} categories={e.categories} startsAt={e.starts_at} doorsAt={e.doors_at} salesFrom={e.sales_from} salesEnd={e.sales_end} priceChangeAt={e.price_change_at} reducedEnabled={e.reduced_enabled} reducedInfo={e.reduced_info} entryNote={e.entry_note} /></div>}
              <div className="ev-conf">
                {!e.venue.layout.generalAdmission && <Link className="btn sm ghost" href={`/admin/sala/${e.slug}`}>Plan sali</Link>}
                {me?.role === "admin" && <Link className="btn sm ghost" href={`/admin/kategorie/${e.slug}`}>Kategorie i strefy cen</Link>}
                <Link className="btn sm ghost" href={`/admin/zamowienia?event=${e.slug}`}>Zamówienia online</Link>
              </div>
              {me?.role === "admin" && <CollectorToggle eventId={e.id} title={e.title} enabled={e.collector_enabled} />}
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
                {e.sales_open && <Link className="btn sm ghost" href="/admin/rezerwacje">Nowa rezerwacja 24 h</Link>}
                <a className="btn sm ghost" href={`/api/admin/orders/export?event=${e.slug}`}>Eksport CSV</a>
              </div>
            </section>
          );
        })}
      </div>

    </>
  );
}
