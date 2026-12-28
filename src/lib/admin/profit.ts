/** Rentowność koncertu: budżet (koszty brutto) kontra sprzedaż (brutto). Czyste obliczenia, daty "YYYY-MM-DD". */
import { daysBetween, planAt, type Daily, type PlanRow } from "./plan";

export type BudgetItem = { name: string; grosze: number };
export type Budget = { items: BudgetItem[]; royaltyPct: number; vatPct: number };

const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

/** Linie „Nazwa; kwota brutto” wklejone z arkusza. Zwraca null, gdy którejś linii nie da się odczytać. */
export function parseBudgetLines(text: string): BudgetItem[] | null {
  const out: BudgetItem[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^(.*?)[;\t]\s*([\d\s ]+(?:[.,]\d{1,2})?)\s*(?:zł)?$/);
    if (!m || !m[1].trim()) return null;
    out.push({ name: m[1].trim(), grosze: Math.round(Number(m[2].replace(/[\s ]/g, "").replace(",", ".")) * 100) });
  }
  return out;
}

export function profitability(b: Budget, daily: Daily[], rows: PlanRow[], o: { salesStart: string | null; concert: string; today: string; sellable: number; avgPriceGrosze: number }) {
  const vat = 1 + b.vatPct / 100, keep = 1 - b.royaltyPct / 100;
  const fixed = b.items.reduce((s, i) => s + i.grosze, 0);
  const profitAt = (gross: number) => Math.round((gross / vat) * keep - fixed);
  const byDay = [...daily].sort((a, z) => a.day.localeCompare(z.day));
  const sold = byDay.reduce((s, d) => s + d.t, 0);
  const revenue = byDay.reduce((s, d) => s + d.r, 0);
  const avg = sold && revenue ? revenue / sold : o.avgPriceGrosze;
  const breakEven = Math.ceil((fixed / keep) * vat);
  const breakEvenTickets = avg ? Math.ceil(breakEven / avg) : null;

  let cum = 0, reachedOn: string | null = null;
  for (const d of byDay) { cum += d.r; if (!reachedOn && fixed > 0 && cum >= breakEven) reachedOn = d.day; }

  const since = addDays(o.today, -14);
  const pace = byDay.filter((d) => d.day > since && d.day <= o.today).reduce((s, d) => s + d.r, 0) / 14;
  const remaining = Math.max(0, breakEven - revenue);
  const forecastOn = !reachedOn && pace > 0 ? addDays(o.today, Math.ceil(remaining / pace)) : null;

  let planOn: string | null = null;
  const last = rows.reduce((m, r) => (r.date > m ? r.date : m), "");
  const start = o.salesStart ?? byDay[0]?.day ?? o.today;
  if (last && fixed > 0) for (let d = start; d <= last; d = addDays(d, 1)) if (planAt(rows, start, d).r >= breakEven) { planOn = d; break; }

  const weeksLeft = Math.max(1, daysBetween(o.today, o.concert) / 7);
  return {
    fixed, revenue, sold, profit: profitAt(revenue), breakEven, breakEvenTickets,
    selloutProfit: profitAt(o.sellable * avg), selloutShare: breakEvenTickets != null && o.sellable ? breakEvenTickets / o.sellable : null,
    progress: breakEven ? revenue / breakEven : 0,
    reachedOn, forecastOn, planOn,
    perWeek: breakEvenTickets == null ? null : Math.ceil(Math.max(0, breakEvenTickets - sold) / weeksLeft),
  };
}
