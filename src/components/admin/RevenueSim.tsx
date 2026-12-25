"use client";
import { useState } from "react";
import { revenueTotals, soldAt, type RevenueRow } from "@/lib/admin/revenue";
import { zl } from "@/lib/format";

export type SimEvent = { id: string; title: string; when: string; priceChange: boolean; collected: number; rows: RevenueRow[] };

const num = (n: number) => n.toLocaleString("pl-PL");
const PRESETS = [25, 50, 70, 85, 100];
const clamp = (v: string) => Math.min(100, Math.max(0, Math.round(Number(v) || 0)));

export default function RevenueSim({ events }: { events: SimEvent[] }) {
  // procent dla całego koncertu + opcjonalne własne wartości dla kategorii
  const [all, setAll] = useState<Record<string, number>>({});
  const [own, setOwn] = useState<Record<string, number>>({});
  const pctOf = (id: string) => (r: RevenueRow) => own[`${id}:${r.code}`] ?? all[id] ?? 100;
  const setEvent = (e: SimEvent, v: number) => {
    setAll((a) => ({ ...a, [e.id]: v }));
    setOwn((o) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith(`${e.id}:`))));
  };
  const totals = events.map((e) => revenueTotals(e.rows, pctOf(e.id)));

  return (
    <>
      <div className="stats">
        <div className="stat"><b>{zl(totals.reduce((t, x) => t + x.revenue, 0))}</b><span>szacunek dla wszystkich koncertów</span></div>
        <div className="stat"><b>{zl(totals.reduce((t, x) => t + x.max, 0))}</b><span>maksimum przy sprzedaży 100%</span></div>
        <div className="stat"><b>{zl(events.reduce((t, e) => t + e.collected, 0))}</b><span>już zebrane (online, grupy, bileterie)</span></div>
      </div>

      {events.map((e, i) => {
        const t = totals[i], value = all[e.id] ?? 100, custom = e.rows.some((r) => own[`${e.id}:${r.code}`] != null);
        return (
          <section key={e.id} className="card" style={{ marginBottom: 20 }}>
            <h2 style={{ margin: 0 }}>{e.title}</h2>
            <div className="note">{e.when}</div>

            <div className="stats">
              <div className="stat"><b>{zl(t.revenue)}</b><span>szacowany przychód ({num(t.tickets)} bil.)</span></div>
              <div className="stat"><b>{zl(t.max)}</b><span>maksimum ({num(t.pool)} bil. w puli)</span></div>
              <div className="stat"><b>{zl(e.collected)}</b><span>już zebrane ({num(t.sold)} bil. sprzedanych)</span></div>
            </div>

            <div className="row" style={{ gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
              <label htmlFor={`p-${e.id}`} style={{ margin: 0, fontWeight: 600 }}>% sprzedaży: {custom ? "różny wg kategorii" : `${value}%`}</label>
              <input id={`p-${e.id}`} type="range" min={0} max={100} step={1} value={value} onChange={(ev) => setEvent(e, clamp(ev.target.value))} style={{ flex: "1 1 200px", padding: 0, accentColor: "var(--acc)" }} />
              {PRESETS.map((p) => <button key={p} type="button" className={`btn sm ${!custom && value === p ? "dark" : "ghost"}`} aria-pressed={!custom && value === p} onClick={() => setEvent(e, p)}>{p}%</button>)}
            </div>

            <div className="tbl-wrap">
              <table className="tbl ptbl">
                <thead><tr><th>Kategoria</th><th className="r">Cena</th><th className="r">Pula</th><th className="r">Sprzedane</th><th className="r">Maksimum</th><th className="r">% sprzedaży</th><th className="r">Bilety</th><th className="r">Szacunek</th></tr></thead>
                <tbody>
                  {e.rows.map((r) => {
                    const p = pctOf(e.id)(r), n = soldAt(r, p);
                    return (
                      <tr key={r.code}>
                        <td>{r.name}{r.blocked > 0 && <span className="sub">zablokowane: {num(r.blocked)}</span>}</td>
                        <td className="r">{zl(r.price)}</td>
                        <td className="r">{num(r.pool)}</td>
                        <td className="r">{num(r.sold)}</td>
                        <td className="r">{zl(r.pool * r.price)}</td>
                        <td className="r"><input type="number" inputMode="numeric" min={0} max={100} value={p} aria-label={`% sprzedaży – ${r.name}, ${e.title}`} style={{ width: 76, textAlign: "right" }} onChange={(ev) => setOwn((o) => ({ ...o, [`${e.id}:${r.code}`]: clamp(ev.target.value) }))} /></td>
                        <td className="r">{num(n)}</td>
                        <td className="r">{zl(n * r.price)}</td>
                      </tr>
                    );
                  })}
                  <tr><td><b>Razem</b></td><td /><td className="r"><b>{num(t.pool)}</b></td><td className="r"><b>{num(t.sold)}</b></td><td className="r"><b>{zl(t.max)}</b></td><td className="r"><b>{t.pool ? Math.round((t.tickets / t.pool) * 100) : 0}%</b></td><td className="r"><b>{num(t.tickets)}</b></td><td className="r"><b>{zl(t.revenue)}</b></td></tr>
                </tbody>
              </table>
            </div>
            {e.priceChange && <p className="note">Ten koncert ma zaplanowaną zmianę cen – symulacja liczy po cenach obowiązujących dziś.</p>}
          </section>
        );
      })}

      <p className="note">Przychód brutto wg aktualnego cennika, przed VAT, prowizjami i kosztami. Nie uwzględnia zniżek dla grup ani biletów ulgowych. Pula to wszystkie miejsca bez zablokowanych.</p>
    </>
  );
}
