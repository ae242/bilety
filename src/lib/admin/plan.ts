/** Realizacja planu sprzedaży – czyste obliczenia (bez bazy), daty jako "YYYY-MM-DD" w czasie polskim. */

export type PlanRow = { date: string; tickets: number; revenue_grosze: number; note?: string | null };
export type Daily = { day: string; ch: "online" | "group" | "partner"; t: number; r: number };
export type Point = { day: string; plan: number; planR: number; actual: number | null; actualR: number | null };

const DAY = 86400000;
const toMs = (d: string) => Date.parse(d + "T00:00:00Z");
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY);

/** Wartość planu (narastająco) w danym dniu: liniowo między punktami, od (start, 0); po ostatnim punkcie – stała. */
export function planAt(rows: PlanRow[], start: string, day: string): { t: number; r: number } {
  const pts = [{ date: start, tickets: 0, revenue_grosze: 0 }, ...rows.filter((r) => r.date > start)];
  if (rows.length === 0 || day <= start) return { t: 0, r: 0 };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (day <= b.date) {
      const f = daysBetween(a.date, day) / Math.max(1, daysBetween(a.date, b.date));
      return { t: a.tickets + (b.tickets - a.tickets) * f, r: a.revenue_grosze + (b.revenue_grosze - a.revenue_grosze) * f };
    }
  }
  const last = pts[pts.length - 1];
  return { t: last.tickets, r: last.revenue_grosze };
}

export type Realization = {
  start: string; end: string; today: string;
  target: { t: number; r: number } | null;
  actual: { t: number; r: number };
  planToday: { t: number; r: number };
  diffToday: { t: number; r: number };
  pctTarget: { t: number; r: number } | null;
  pace14: number; requiredPace: number | null; daysLeft: number;
  forecast: { t: number; r: number };
  channels: Record<"online" | "group" | "partner", { t: number; r: number }>;
  milestones: (PlanRow & { actualT: number | null; actualR: number | null; state: "done" | "missed" | "open" })[];
  series: Point[];
};

export function realization(rows: PlanRow[], daily: Daily[], o: { salesStart: string | null; concert: string; today: string; cap?: number }): Realization {
  const plan = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const firstSale = daily.length ? daily.reduce((m, d) => (d.day < m ? d.day : m), daily[0].day) : null;
  const start = o.salesStart ?? [firstSale, o.today].filter(Boolean).sort()[0]!;
  const end = [o.concert, plan.at(-1)?.date ?? o.concert].sort().at(-1)!;
  const today = o.today;

  const byDay = new Map<string, { t: number; r: number }>();
  const channels = { online: { t: 0, r: 0 }, group: { t: 0, r: 0 }, partner: { t: 0, r: 0 } };
  for (const d of daily) {
    const x = byDay.get(d.day) ?? { t: 0, r: 0 };
    x.t += d.t; x.r += d.r; byDay.set(d.day, x);
    channels[d.ch].t += d.t; channels[d.ch].r += d.r;
  }
  const cumAt = (day: string) => { let t = 0, r = 0; for (const [d, v] of byDay) if (d <= day) { t += v.t; r += v.r; } return { t, r }; };
  const actual = cumAt(today);

  const target = plan.length ? { t: plan.at(-1)!.tickets, r: plan.at(-1)!.revenue_grosze } : null;
  const pT = planAt(plan, start, today);
  const last14 = cumAt(today).t - cumAt(toDay(toMs(today) - 14 * DAY)).t;
  const pace14 = last14 / 14;
  const daysLeft = Math.max(0, daysBetween(today, o.concert));
  const avgPrice = actual.t ? actual.r / actual.t : target && target.t ? target.r / target.t : 0;
  const fT = Math.min(o.cap ?? Infinity, actual.t + pace14 * daysLeft);

  const series: Point[] = [];
  const from = [start, firstSale ?? start].sort()[0];
  const step = Math.max(1, Math.ceil(daysBetween(from, end) / 400));
  let t = 0, r = 0;
  const sortedDays = [...byDay.keys()].sort();
  let k = 0;
  for (let ms = toMs(from); ms <= toMs(end); ms += DAY) {
    const day = toDay(ms);
    while (k < sortedDays.length && sortedDays[k] <= day) { const v = byDay.get(sortedDays[k++])!; t += v.t; r += v.r; }
    const isStep = daysBetween(from, day) % step === 0 || day === today || day === end || plan.some((p) => p.date === day);
    if (!isStep) continue;
    const p = planAt(plan, start, day);
    series.push({ day, plan: p.t, planR: p.r, actual: day <= today ? t : null, actualR: day <= today ? r : null });
  }

  return {
    start, end, today, target, actual,
    planToday: pT,
    diffToday: { t: actual.t - pT.t, r: actual.r - pT.r },
    pctTarget: target ? { t: target.t ? actual.t / target.t : 0, r: target.r ? actual.r / target.r : 0 } : null,
    pace14,
    requiredPace: target ? Math.max(0, target.t - actual.t) / Math.max(1, daysLeft) : null,
    daysLeft,
    forecast: { t: fT, r: actual.r + (fT - actual.t) * avgPrice },
    channels,
    milestones: plan.map((m) => {
      if (m.date <= today) { const c = cumAt(m.date); return { ...m, actualT: c.t, actualR: c.r, state: c.t >= m.tickets ? "done" : "missed" }; }
      return { ...m, actualT: null, actualR: null, state: actual.t >= m.tickets ? "done" : "open" };
    }),
    series,
  };
}

/** Propozycja planu do edycji: cele na koniec każdego miesiąca, typowa krzywa sprzedaży koncertu
 *  (szybki start po ogłoszeniu, spokojny środek, przyspieszenie w ostatnich tygodniach). */
export function proposePlan(o: { start: string; concert: string; tickets: number; avgPriceGrosze: number }): PlanRow[] {
  const total = daysBetween(o.start, o.concert);
  if (total <= 0 || o.tickets <= 0) return [];
  const curve = (x: number) => (x <= 0.1 ? 2 * x : x <= 0.8 ? 0.2 + ((x - 0.1) / 0.7) * 0.4 : 0.6 + ((x - 0.8) / 0.2) * 0.4);
  const dates: string[] = [];
  const s = new Date(toMs(o.start));
  for (let y = s.getUTCFullYear(), m = s.getUTCMonth(); ; m++) {
    const endOfMonth = toDay(Date.UTC(y, m + 1, 0));
    if (endOfMonth >= o.concert) break;
    if (endOfMonth > o.start) dates.push(endOfMonth);
  }
  dates.push(toDay(toMs(o.concert) - DAY));
  return dates.map((d, i) => {
    const t = i === dates.length - 1 ? o.tickets : Math.round(o.tickets * curve(daysBetween(o.start, d) / total));
    return { date: d, tickets: t, revenue_grosze: Math.round((t * o.avgPriceGrosze) / 100) * 100, note: null };
  });
}
