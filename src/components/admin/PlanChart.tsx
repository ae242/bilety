"use client";
import { useMemo, useRef, useState } from "react";
import type { Point } from "@/lib/admin/plan";

const W = 760, H = 280, L = 56, R = 16, T = 16, B = 34;
const zl = (g: number) => Math.round(g / 100).toLocaleString("pl-PL") + " zł";
const num = (n: number) => Math.round(n).toLocaleString("pl-PL");
const MONTHS = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

function niceMax(v: number) {
  if (v <= 0) return 10;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
const compact = (v: number, money: boolean) => {
  const x = money ? v / 100 : v;
  return x >= 1000 ? `${(x / 1000).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} tys.` : num(x);
};

/** Narastająco: plan (przerywana) vs wykonanie (ciągła). Jedna oś – bilety albo przychód, przełączane. */
export default function PlanChart({ series, today, title }: { series: Point[]; today: string; title: string }) {
  const [mode, setMode] = useState<"t" | "r">("t");
  const [hi, setHi] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const money = mode === "r";
  const pv = (p: Point) => (money ? p.planR : p.plan);
  const av = (p: Point) => (money ? p.actualR : p.actual);

  const g = useMemo(() => {
    const n = series.length;
    const max = niceMax(Math.max(1, ...series.map((p) => Math.max(pv(p), av(p) ?? 0))) * 1.05);
    const x = (i: number) => L + (n <= 1 ? 0 : (i / (n - 1)) * (W - L - R));
    const y = (v: number) => T + (1 - v / max) * (H - T - B);
    const planD = series.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(pv(p)).toFixed(1)}`).join("");
    const act = series.map((p, i) => [i, av(p)] as const).filter(([, v]) => v != null) as [number, number][];
    const actD = act.map(([i, v], k) => `${k ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    const areaD = act.length ? `${actD}L${x(act.at(-1)![0]).toFixed(1)},${y(0)}L${x(act[0][0]).toFixed(1)},${y(0)}Z` : "";
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
    const months: { i: number; label: string }[] = [];
    series.forEach((p, i) => {
      const [yy, mm] = p.day.split("-");
      const prev = series[i - 1]?.day.slice(0, 7);
      if (i > 0 && prev !== p.day.slice(0, 7)) months.push({ i, label: mm === "01" ? `${MONTHS[0]} ${yy}` : MONTHS[+mm - 1] });
    });
    const ti = series.findIndex((p) => p.day >= today);
    return { x, y, planD, actD, areaD, ticks, months, ti, lastAct: act.at(-1) };
  }, [series, today, money]); // eslint-disable-line react-hooks/exhaustive-deps

  function move(e: React.PointerEvent<SVGSVGElement>) {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const n = series.length;
    const i = Math.round(((px - L) / (W - L - R)) * (n - 1));
    setHi(i >= 0 && i < n ? i : null);
  }

  const h = hi != null ? series[hi] : null;
  const fmt = (v: number) => (money ? zl(v) : `${num(v)} bil.`);
  const monthStep = Math.max(1, Math.ceil(g.months.length / 8));

  return (
    <div>
      <div className="row" style={{ justifyContent: "space-between", margin: "6px 0" }}>
        <div className="legend2" aria-hidden="true">
          <span><i style={{ borderColor: "var(--plan)", borderTopStyle: "dashed" }} />Plan (narastająco)</span>
          <span><i style={{ borderColor: "var(--real)" }} />Wykonanie</span>
        </div>
        <div className="seg" role="group" aria-label="Miara">
          <button aria-pressed={mode === "t"} onClick={() => setMode("t")}>Bilety</button>
          <button aria-pressed={mode === "r"} onClick={() => setMode("r")}>Przychód</button>
        </div>
      </div>
      <div className="pchart">
        <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: plan i wykonanie ${money ? "przychodu" : "sprzedaży biletów"} narastająco`}
          onPointerMove={move} onPointerLeave={() => setHi(null)} style={{ touchAction: "pan-y" }}>
          {g.ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={g.y(t)} y2={g.y(t)} stroke="var(--grid)" strokeWidth={1} />
              <text x={L - 8} y={g.y(t) + 4} textAnchor="end" fontSize={11} fill="var(--mut)">{compact(t, money)}</text>
            </g>
          ))}
          {g.months.filter((_, k) => k % monthStep === 0).map((m) => (
            <text key={m.i} x={g.x(m.i)} y={H - 10} textAnchor="middle" fontSize={11} fill="var(--mut)">{m.label}</text>
          ))}
          {g.areaD && <path d={g.areaD} fill="var(--real)" opacity={0.1} />}
          <path d={g.planD} fill="none" stroke="var(--plan)" strokeWidth={2} strokeDasharray="6 5" strokeLinejoin="round" strokeLinecap="round" />
          {g.actD && <path d={g.actD} fill="none" stroke="var(--real)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
          {g.ti >= 0 && <>
            <line x1={g.x(g.ti)} x2={g.x(g.ti)} y1={T} y2={H - B} stroke="var(--mut)" strokeWidth={1} />
            <text x={g.x(g.ti) + 4} y={T + 10} fontSize={11} fill="var(--mut)">dziś</text>
          </>}
          {g.lastAct && <>
            <circle cx={g.x(g.lastAct[0])} cy={g.y(g.lastAct[1])} r={4.5} fill="var(--real)" stroke="var(--card)" strokeWidth={2} />
          </>}
          {h && hi != null && <>
            <line x1={g.x(hi)} x2={g.x(hi)} y1={T} y2={H - B} stroke="var(--ink)" strokeWidth={1} opacity={0.35} />
            <circle cx={g.x(hi)} cy={g.y(pv(h))} r={4} fill="var(--plan)" stroke="var(--card)" strokeWidth={2} />
            {av(h) != null && <circle cx={g.x(hi)} cy={g.y(av(h)!)} r={4} fill="var(--real)" stroke="var(--card)" strokeWidth={2} />}
          </>}
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--line)" strokeWidth={1} />
        </svg>
        {h && hi != null && (
          <div className="tip" style={{ left: `${(g.x(hi) / W) * 100}%`, top: `${(Math.min(g.y(pv(h)), g.y(av(h) ?? pv(h))) / H) * 100}%` }}>
            <div>{new Date(h.day + "T12:00:00Z").toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })}</div>
            <div>Plan: <b>{fmt(pv(h))}</b></div>
            {av(h) != null && <div>Wykonanie: <b>{fmt(av(h)!)}</b> ({av(h)! - pv(h) >= 0 ? "+" : "−"}{fmt(Math.abs(av(h)! - pv(h)))})</div>}
          </div>
        )}
      </div>
    </div>
  );
}
