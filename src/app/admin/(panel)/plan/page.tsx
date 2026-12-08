import { currentAdmin } from "@/lib/admin/auth";
import { adminEvents, eventStats, getPlan } from "@/lib/admin/data";
import { realization } from "@/lib/admin/plan";
import { dateLong, time, zl } from "@/lib/format";
import PlanChart from "@/components/admin/PlanChart";
import PlanEditor from "@/components/admin/PlanEditor";

export const metadata = { title: "Plan sprzedaży" };

const warsawDay = (d: Date | string) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
const num = (n: number) => Math.round(n).toLocaleString("pl-PL");
const pct = (x: number) => `${Math.round(x * 100)}%`;
const zlr = (g: number) => zl(Math.round(g / 100) * 100);
const dShort = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" });
const signed = (n: number, f: (x: number) => string) => `${n >= 0 ? "+" : "−"}${f(Math.abs(n))}`;
const CH = { online: "Online", group: "Grupy", partner: "Bileterie (wg cennika)" } as const;

export default async function PlanPage() {
  const [events, me] = await Promise.all([adminEvents(), currentAdmin()]);
  const today = warsawDay(new Date());
  const data = await Promise.all(events.map(async (e) => {
    const [plan, stats] = await Promise.all([getPlan(e.id), eventStats(e.id)]);
    const sellable = stats.capacity - stats.blocked;
    const capAll = stats.by_category.reduce((t, c) => t + c.capacity, 0);
    const avg = capAll ? stats.by_category.reduce((t, c) => t + c.price * c.capacity, 0) / capAll : 0;
    const concert = warsawDay(e.starts_at);
    return { e, plan, sellable, avg, concert, r: realization(plan.rows, plan.daily, { salesStart: plan.salesStart, concert, today, cap: sellable }) };
  }));

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Plan sprzedaży</h1>
          <p style={{ maxWidth: 760 }}>Realizacja planu: wszystkie kanały razem – online, grupy (po rabatach) i bileterie (miejsca oznaczone jako sprzedane, wg cennika). Zwroty i anulowane zamówienia nie są liczone.</p>
        </div>
      </div>

      {data.map(({ e, plan, sellable, avg, concert, r }) => (
        <section key={e.id} className="card" style={{ marginBottom: 20 }}>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
            <div><h2 style={{ margin: 0 }}>{e.venue.city}</h2><div className="note">{dateLong(e.starts_at)}, {time(e.starts_at)} · {sellable} miejsc w sprzedaży · do koncertu {r.daysLeft} dni</div></div>
          </div>
          {me?.role === "admin" && plan.rows.length > 0 && <div style={{ marginTop: 10 }}><PlanEditor eventId={e.id} concert={concert} today={today} salesStart={plan.salesStart} rows={plan.rows} sellable={sellable} avgPriceGrosze={Math.round(avg)} /></div>}

          {!r.target ? (
            <>
              <div className="msg" style={{ marginTop: 12 }}>Ten koncert nie ma jeszcze planu sprzedaży.{me?.role !== "admin" && " Plan ustala administrator."}</div>
              {me?.role === "admin" && <PlanEditor eventId={e.id} concert={concert} today={today} salesStart={plan.salesStart} rows={[]} sellable={sellable} avgPriceGrosze={Math.round(avg)} startOpen />}
              <div className="stats">
                <div className="stat"><b>{num(r.actual.t)}</b><span>sprzedane bilety</span></div>
                <div className="stat"><b>{zlr(r.actual.r)}</b><span>przychód</span></div>
              </div>
            </>
          ) : (
            <>
              <div className="stats">
                <div className="stat"><b>{num(r.actual.t)} / {num(r.target.t)}</b><span>bilety – {pct(r.pctTarget!.t)} celu</span></div>
                <div className="stat"><b>{zlr(r.actual.r)}</b><span>przychód – {pct(r.pctTarget!.r)} z {zlr(r.target.r)}</span></div>
                <div className="stat">
                  <b className={r.diffToday.t >= 0 ? "ahead" : "behind"}>{signed(r.diffToday.t, num)} bil.</b>
                  <span>{r.diffToday.t >= 0 ? "▲ przed planem" : "▼ za planem"} na dziś (plan: {num(r.planToday.t)}, {signed(r.diffToday.r, zlr)})</span>
                </div>
                <div className="stat"><b>{r.pace14.toLocaleString("pl-PL", { maximumFractionDigits: 1 })} / dzień</b><span>tempo z 14 dni · potrzebne {r.requiredPace!.toLocaleString("pl-PL", { maximumFractionDigits: 1 })} / dzień</span></div>
                <div className="stat"><b>{num(r.forecast.t)}</b><span>prognoza na koncert przy obecnym tempie ({pct(r.forecast.t / r.target.t)} celu)</span></div>
              </div>

              <PlanChart series={r.series} today={today} title={`Plan sprzedaży – ${e.venue.city}`} />

              <h3 style={{ fontSize: 20, margin: "18px 0 8px" }}>Kamienie milowe</h3>
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead><tr><th>Do dnia</th><th className="r">Plan bil.</th><th className="r">Wykonanie</th><th className="r">%</th><th className="r">Plan zł</th><th className="r">Wykonanie zł</th><th>Status</th><th>Uwagi</th></tr></thead>
                  <tbody>
                    {r.milestones.map((m) => {
                      const aT = m.actualT ?? r.actual.t, aR = m.actualR ?? r.actual.r;
                      return (
                        <tr key={m.date}>
                          <td>{dShort(m.date)}</td>
                          <td className="r">{num(m.tickets)}</td>
                          <td className="r">{num(aT)}{m.actualT == null && <span className="sub">na dziś</span>}</td>
                          <td className="r">{m.tickets ? pct(aT / m.tickets) : "—"}</td>
                          <td className="r">{zlr(m.revenue_grosze)}</td>
                          <td className="r">{zlr(aR)}</td>
                          <td>{m.state === "done" ? <span className="badge b-paid">✓ osiągnięty</span> : m.state === "missed" ? <span className="badge b-conflict">✗ nieosiągnięty</span> : <span className="badge">w toku</span>}</td>
                          <td className="note" style={{ margin: 0 }}>{m.note ?? ""}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <h3 style={{ fontSize: 20, margin: "18px 0 8px" }}>Sprzedaż wg kanału</h3>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Kanał</th><th className="r">Bilety</th><th className="r">Przychód</th><th className="r">Udział w biletach</th></tr></thead>
              <tbody>
                {(Object.keys(CH) as (keyof typeof CH)[]).map((k) => (
                  <tr key={k}><td>{CH[k]}</td><td className="r">{num(r.channels[k].t)}</td><td className="r">{zlr(r.channels[k].r)}</td><td className="r">{r.actual.t ? pct(r.channels[k].t / r.actual.t) : "—"}</td></tr>
                ))}
                <tr><td><b>Razem</b></td><td className="r"><b>{num(r.actual.t)}</b></td><td className="r"><b>{zlr(r.actual.r)}</b></td><td className="r">100%</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
