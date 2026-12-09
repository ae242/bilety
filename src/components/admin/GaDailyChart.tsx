"use client";
import { useMemo, useRef, useState } from "react";

type Day = { day: string; sessions: number; purchases: number; revenue: number };
type Mode = "sessions" | "purchases" | "revenue";

const W = 760, H = 240, L = 52, R = 12, T = 14, B = 30;
const LABEL: Record<Mode, string> = { sessions: "Sesje", purchases: "Zakupy", revenue: "Przychód" };
const num = (n: number) => Math.round(n).toLocaleString("pl-PL");
const fmt = (m: Mode, v: number) => (m === "revenue" ? `${v.toLocaleString("pl-PL", { maximumFractionDigits: 0 })} zł` : num(v));
const short = (v: number) => (v >= 1000 ? `${(v / 1000).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} tys.` : num(v));

function niceMax(v: number) {
  if (v <= 0) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/** Dzienne słupki z GA4 – jedna miara naraz (przełącznik), jedna oś. */
export default function GaDailyChart({ days }: { days: Day[] }) {
  const [mode, setMode] = useState<Mode>("sessions");
  const [hi, setHi] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const n = days.length;

  const g = useMemo(() => {
    const max = niceMax(Math.max(...days.map((d) => d[mode]), 0) * 1.05);
    const step = (W - L - R) / Math.max(n, 1);
    const gap = Math.min(2, step * 0.3);
    const bw = Math.max(1, step - gap);
    const x = (i: number) => L + i * step + gap / 2;
    const y = (v: number) => T + (1 - v / max) * (H - T - B);
    const ticks = [0, 0.5, 1].map((f) => f * max);
    const every = Math.max(1, Math.ceil(n / 8));
    return { max, step, bw, x, y, ticks, every };
  }, [days, mode, n]);

  function move(e: React.PointerEvent<SVGSVGElement>) {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.floor((px - L) / g.step);
    setHi(i >= 0 && i < n ? i : null);
  }

  const bar = (v: number, i: number) => {
    const top = g.y(v), base = g.y(0), h = Math.max(base - top, v > 0 ? 1.5 : 0);
    if (!h) return null;
    const r = Math.min(4, g.bw / 2, h);
    const x0 = g.x(i), x1 = x0 + g.bw;
    // Zaokrąglony tylko górny koniec, podstawa przy osi prosta.
    return <path key={i} d={`M${x0},${base}V${base - h + r}Q${x0},${base - h} ${x0 + r},${base - h}H${x1 - r}Q${x1},${base - h} ${x1},${base - h + r}V${base}Z`} fill="var(--plan)" opacity={hi == null || hi === i ? 1 : 0.45} />;
  };
  const h = hi != null ? days[hi] : null;
  const total = days.reduce((s, d) => s + d[mode], 0);

  return (
    <div>
      <div className="row" style={{ justifyContent: "space-between", margin: "6px 0" }}>
        <span className="note">{LABEL[mode]} w okresie: <b style={{ color: "var(--ink)" }}>{fmt(mode, total)}</b></span>
        <div className="seg" role="group" aria-label="Miara">
          {(Object.keys(LABEL) as Mode[]).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{LABEL[m]}</button>)}
        </div>
      </div>
      <div className="pchart">
        <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${LABEL[mode]} dziennie, razem ${fmt(mode, total)}`}
          onPointerMove={move} onPointerLeave={() => setHi(null)} style={{ touchAction: "pan-y" }}>
          {g.ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={g.y(t)} y2={g.y(t)} stroke="var(--grid)" strokeWidth={1} />
              <text x={L - 8} y={g.y(t) + 4} textAnchor="end" fontSize={11} fill="var(--mut)">{short(t)}</text>
            </g>
          ))}
          {days.map((d, i) => bar(d[mode], i))}
          {days.map((d, i) => (i % g.every === 0 ? (
            <text key={d.day} x={g.x(i) + g.bw / 2} y={H - 10} textAnchor="middle" fontSize={11} fill="var(--mut)">
              {new Date(d.day + "T12:00:00Z").toLocaleDateString("pl-PL", { day: "numeric", month: "short" })}
            </text>
          ) : null))}
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--line)" strokeWidth={1} />
        </svg>
        {h && hi != null && (
          <div className="tip" style={{ left: `${((g.x(hi) + g.bw / 2) / W) * 100}%`, top: 0, transform: "translate(-50%, 0)" }}>
            <div>{new Date(h.day + "T12:00:00Z").toLocaleDateString("pl-PL", { weekday: "short", day: "numeric", month: "long" })}</div>
            <div>Sesje: <b>{num(h.sessions)}</b> · Zakupy: <b>{num(h.purchases)}</b></div>
            <div>Przychód: <b>{fmt("revenue", h.revenue)}</b></div>
          </div>
        )}
      </div>
      <details style={{ marginTop: 8 }}>
        <summary className="note" style={{ cursor: "pointer" }}>Tabela dzienna</summary>
        <div className="tbl-wrap" style={{ marginTop: 8, maxHeight: 320, overflow: "auto" }}>
          <table className="tbl">
            <thead><tr><th>Dzień</th><th className="r">Sesje</th><th className="r">Zakupy</th><th className="r">Przychód</th></tr></thead>
            <tbody>{[...days].reverse().map((d) => <tr key={d.day}><td>{d.day}</td><td className="r">{num(d.sessions)}</td><td className="r">{num(d.purchases)}</td><td className="r">{fmt("revenue", d.revenue)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
