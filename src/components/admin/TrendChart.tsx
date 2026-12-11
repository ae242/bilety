"use client";
import { useMemo, useRef, useState } from "react";

export type TrendSeries = { id: string; name: string; tickets: number[]; revenue: number[] };

/** Kolory linii (sprawdzone walidatorem palety dla jasnego i ciemnego motywu), w stałej kolejności koncertów. */
const COLORS = ["light-dark(#e8590c,#f76707)", "light-dark(#5f3dc4,#9775fa)", "light-dark(#0b7a5a,#12b886)", "light-dark(#1c7ed6,#339af0)"];
const zl = (g: number) => Math.round(g / 100).toLocaleString("pl-PL") + " zł";
const dd = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pl-PL", { day: "numeric", month: "short" });

/** Narastająca sprzedaż biletów (albo przychodu) dzień po dniu, jedna linia na koncert. */
export default function TrendChart({ days, series }: { days: string[]; series: TrendSeries[] }) {
  const [metric, setMetric] = useState<"tickets" | "revenue">("tickets");
  const [hi, setHi] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const W = 760, H = 280, L = 56, R = 130, T = 14, B = 30;
  const val = (s: TrendSeries) => (metric === "tickets" ? s.tickets : s.revenue);
  const fmt = (v: number) => (metric === "tickets" ? `${v.toLocaleString("pl-PL")} bil.` : zl(v));
  const max = useMemo(() => {
    const m = Math.max(1, ...series.flatMap((s) => (metric === "tickets" ? s.tickets : s.revenue)));
    const step = 10 ** Math.floor(Math.log10(m));
    return Math.ceil(m / step) * step;
  }, [series, metric]);
  const n = days.length;
  const x = (i: number) => L + (n <= 1 ? 0 : (i / (n - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => k * max);
  const labelsAt = n <= 1 ? [0] : [...new Set([0, Math.round((n - 1) / 3), Math.round((2 * (n - 1)) / 3), n - 1])];

  // etykiety na końcu linii, rozsunięte, żeby się nie nakładały
  const ends = series.map((s, i) => ({ i, y: y(val(s)[n - 1] ?? 0) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 16) ends[k].y = ends[k - 1].y + 16;

  function move(e: React.PointerEvent) {
    const r = svg.current?.getBoundingClientRect();
    if (!r || n < 1) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    setHi(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
  }

  return (
    <div className="trend">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div className="seg" role="group" aria-label="Miara">
          <button aria-pressed={metric === "tickets"} onClick={() => setMetric("tickets")}>Bilety</button>
          <button aria-pressed={metric === "revenue"} onClick={() => setMetric("revenue")}>Przychód</button>
        </div>
        <div className="keys" style={{ margin: 0 }}>
          {series.map((s, i) => <span key={s.id}><i className="sw" style={{ background: COLORS[i % COLORS.length], height: 3, borderRadius: 2 }} />{s.name}</span>)}
          <button type="button" className="linkbtn" onClick={() => setTable(!table)}>{table ? "Wykres" : "Tabela"}</button>
        </div>
      </div>
      {table ? (
        <div className="tbl-wrap" style={{ maxHeight: 320, overflow: "auto", marginTop: 8 }}>
          <table className="tbl"><thead><tr><th>Dzień</th>{series.map((s) => <th key={s.id} className="r">{s.name}</th>)}</tr></thead>
            <tbody>{days.map((d, i) => <tr key={d}><td>{dd(d)}</td>{series.map((s) => <td key={s.id} className="r">{fmt(val(s)[i])}</td>)}</tr>).reverse()}</tbody></table>
        </div>
      ) : (
        <div style={{ position: "relative" }}>
          <svg ref={svg} viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Narastająca sprzedaż ${metric === "tickets" ? "biletów" : "przychodu"} według koncertów`}
            onPointerMove={move} onPointerLeave={() => setHi(null)} style={{ display: "block", touchAction: "pan-y" }}>
            {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="var(--mut)">{metric === "tickets" ? Math.round(t).toLocaleString("pl-PL") : `${Math.round(t / 100 / 1000)} tys.`}</text></g>)}
            {labelsAt.map((i) => <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize={11} fill="var(--mut)">{dd(days[i])}</text>)}
            {series.map((s, i) => {
              const v = val(s);
              const d = v.map((p, k) => `${k ? "L" : "M"}${x(k).toFixed(1)},${y(p).toFixed(1)}`).join("");
              return <path key={s.id} d={d} fill="none" style={{ stroke: COLORS[i % COLORS.length] }} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />;
            })}
            {ends.map((e) => <text key={e.i} x={W - R + 8} y={e.y + 4} fontSize={12} fill="var(--ink)">{fmt(val(series[e.i])[n - 1] ?? 0)}</text>)}
            {hi != null && <>
              <line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} stroke="var(--mut)" strokeWidth={1} strokeDasharray="3 3" />
              {series.map((s, i) => <circle key={s.id} cx={x(hi)} cy={y(val(s)[hi])} r={4.5} style={{ fill: COLORS[i % COLORS.length] }} stroke="var(--card)" strokeWidth={2} />)}
            </>}
          </svg>
          {hi != null && (
            <div className="trend-tip" style={{ left: `${(x(hi) / W) * 100}%` }}>
              <b>{dd(days[hi])}</b>
              {series.map((s, i) => <span key={s.id}><i className="sw" style={{ background: COLORS[i % COLORS.length] }} />{s.name}: {fmt(val(s)[hi])}</span>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
