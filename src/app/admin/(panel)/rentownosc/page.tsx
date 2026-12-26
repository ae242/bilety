import { requireAdminPage } from "@/lib/admin/auth";
import { adminEvents, eventStats, getPlan } from "@/lib/admin/data";
import { profitability, type Budget } from "@/lib/admin/profit";
import { db } from "@/lib/db";
import { dateLong, time, zl } from "@/lib/format";
import BudgetEditor from "@/components/admin/BudgetEditor";

export const metadata = { title: "Rentowność" };
export const dynamic = "force-dynamic";

const warsawDay = (d: Date | string) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
const num = (n: number) => Math.round(n).toLocaleString("pl-PL");
const pct = (x: number) => `${Math.round(x * 100)}%`;
const zlr = (g: number) => `${g < 0 ? "−" : ""}${zl(Math.round(Math.abs(g) / 100) * 100)}`;
const day = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
const EMPTY: Budget = { items: [], royaltyPct: 8, vatPct: 8 };

export default async function ProfitPage() {
  await requireAdminPage("admin");
  const events = await adminEvents();
  const saved = await db().from("app_settings").select("key,value").in("key", events.map((e) => `budget:${e.id}`));
  if (saved.error) throw saved.error;
  const budgets = new Map((saved.data ?? []).map((r) => [r.key as string, JSON.parse(r.value as string) as Budget]));
  const today = warsawDay(new Date());

  const data = await Promise.all(events.map(async (e) => {
    const [plan, stats] = await Promise.all([getPlan(e.id), eventStats(e.id)]);
    const sellable = stats.capacity - stats.blocked;
    // Wagi to miejsca wolne i sprzedane – zablokowane nie zawyżają udziału swojej kategorii cenowej.
    const cap = stats.by_category.reduce((t, c) => t + c.available + c.sold, 0);
    const avg = cap ? stats.by_category.reduce((t, c) => t + c.price * (c.available + c.sold), 0) / cap : 0;
    const concert = warsawDay(e.starts_at);
    const budget = budgets.get(`budget:${e.id}`) ?? EMPTY;
    const r = profitability(budget, plan.daily, plan.rows, { salesStart: plan.salesStart, concert, today, sellable, avgPriceGrosze: avg });
    return { e, budget, r, sellable, concert };
  }));

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Rentowność</h1>
          <p style={{ maxWidth: 760 }}>Kiedy koncert zwróci koszty. Sprzedaż ze wszystkich kanałów jak w Planie sprzedaży, przeliczona na netto, minus ZAiKS i koszty z budżetu. Bez prowizji operatora płatności i bileterii.</p>
        </div>
      </div>

      {data.map(({ e, budget, r, sellable, concert }) => (
        <section key={e.id} className="card" style={{ marginBottom: 20 }}>
          <h2 style={{ margin: 0 }}>{e.title}</h2>
          <div className="note">{dateLong(e.starts_at)}, {time(e.starts_at)} · {sellable} miejsc w sprzedaży</div>

          {!budget.items.length ? <div className="msg" style={{ marginTop: 12 }}>Wpisz budżet poniżej, żeby policzyć rentowność.</div> : (
            <>
              <div className="stats">
                <div className="stat"><b className={r.profit >= 0 ? "ahead" : "behind"}>{zlr(r.profit)}</b><span>wynik dziś (netto)</span></div>
                <div className="stat"><b>{zlr(r.breakEven)}</b><span>próg rentowności (przychód brutto)</span></div>
                <div className="stat"><b>{r.breakEvenTickets == null ? "—" : `${num(r.sold)} / ${num(r.breakEvenTickets)}`}</b><span>bilety do progu{r.selloutShare != null && ` (${pct(r.selloutShare)} sali)`}</span></div>
                <div className="stat"><b>{zlr(r.fixed)}</b><span>koszty netto bez ZAiKS</span></div>
                <div className="stat"><b>{zlr(r.selloutProfit)}</b><span>wynik przy komplecie</span></div>
              </div>

              <div style={{ height: 12, borderRadius: 6, background: "color-mix(in srgb,var(--ink) 8%,transparent)", marginTop: 4 }} role="img" aria-label={`Przychód to ${pct(r.progress)} progu rentowności`}>
                <div style={{ width: `${Math.min(100, r.progress * 100)}%`, height: "100%", borderRadius: 6, background: "var(--plan)" }} />
              </div>
              <p className="note" style={{ marginTop: 6 }}>Przychód {zlr(r.revenue)} to {pct(r.progress)} progu.</p>

              <h3 style={{ fontSize: 20, margin: "14px 0 6px" }}>Kiedy rentowność</h3>
              <ul style={{ paddingLeft: 18, margin: 0, lineHeight: 1.7 }}>
                {r.selloutShare != null && r.selloutShare > 1 && <li><b className="behind">Przy tych kosztach i cenach nawet komplet nie zwraca kosztów.</b></li>}
                {r.reachedOn ? <li><b className="ahead">Osiągnięta {day(r.reachedOn)}.</b></li> : (
                  <>
                    <li>Przy obecnym tempie (ostatnie 14 dni): {r.forecastOn ? <><b>{day(r.forecastOn)}</b>{r.forecastOn > concert && <span className="behind"> – po koncercie</span>}</> : <b>brak sprzedaży, nie da się prognozować</b>}.</li>
                    <li>Według planu sprzedaży: {r.planOn ? <b>{day(r.planOn)}</b> : <b>brak planu sięgającego progu</b>}.</li>
                    {r.perWeek != null && <li>Żeby zdążyć przed koncertem, trzeba sprzedawać średnio <b>{num(r.perWeek)} biletów tygodniowo</b>.</li>}
                  </>
                )}
              </ul>
            </>
          )}
          <BudgetEditor eventId={e.id} budget={budget} open={!budget.items.length} />
        </section>
      ))}
    </>
  );
}
