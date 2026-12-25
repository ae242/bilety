import { SHOP_DOMAIN } from "@/lib/domain";
import Link from "next/link";
import { db } from "@/lib/db";
import { zl, TZ } from "@/lib/format";
import { THEME_LABEL, type Theme } from "@/lib/theme";
import { FUNNEL, GA4_PROPERTY_ID, ga4Configured, ga4Report, ga4ServiceEmail, makeRange, pivotFunnel, type Report, type Row } from "@/lib/admin/ga4";
import GaDailyChart from "@/components/admin/GaDailyChart";

export const metadata = { title: "Analityka (GA4)" };
export const dynamic = "force-dynamic";

const PRESETS = [["7", "7 dni"], ["28", "28 dni"], ["90", "90 dni"]] as const;
const STEP: Record<(typeof FUNNEL)[number], string> = { view_item: "Obejrzeli koncert", add_to_cart: "Zarezerwowali miejsca", begin_checkout: "Przeszli do płatności", purchase: "Kupili bilety" };
const DEVICE: Record<string, string> = { mobile: "Telefon", desktop: "Komputer", tablet: "Tablet" };
const CITY: Record<string, string> = { Warsaw: "Warszawa", Krakow: "Kraków", Cracow: "Kraków", Wroclaw: "Wrocław", Gdansk: "Gdańsk", Poznan: "Poznań", Lodz: "Łódź", Prague: "Praga", Berlin: "Berlin", Vienna: "Wiedeń", London: "Londyn", "(not set)": "nieznane" };
const plDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" });

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const minus = (iso: string, d: number) => new Date(new Date(iso + "T12:00:00Z").getTime() - d * 86_400_000).toISOString().slice(0, 10);
const num = (n: number) => Math.round(n).toLocaleString("pl-PL");
const pln = (v: number) => zl(Math.round(v * 100));
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toLocaleString("pl-PL", { maximumFractionDigits: 1 })}%` : "—");

function Delta({ cur, prev }: { cur: number; prev: number }) {
  if (!prev) return cur ? <span className="note"> · nowe</span> : null;
  const d = (cur - prev) / prev;
  if (Math.abs(d) < 0.005) return <span className="note"> · bez zmian</span>;
  return <span className={d > 0 ? "ahead" : "behind"} style={{ fontSize: 12.5 }}> · {d > 0 ? "▲" : "▼"} {Math.abs(d * 100).toLocaleString("pl-PL", { maximumFractionDigits: 0 })}%</span>;
}

function TopTable({ title, head, rows, label }: { title: string; head: string; rows: Row[]; label?: (s: string) => string }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="note">Brak danych w tym okresie.</p> : (
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{head}</th><th className="r">Sesje</th><th className="r">Zakupy</th><th className="r">Konwersja</th><th className="r">Przychód</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.d[0]}><td>{label ? label(r.d[0]) : r.d[0] === "(not set)" ? "nieznane" : r.d[0]}</td><td className="r">{num(r.m[0])}</td><td className="r">{num(r.m[1])}</td><td className="r">{pct(r.m[1], r.m[0])}</td><td className="r">{pln(r.m[2])}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </section>
  );
}

function SplitTable({ title, note, rows, label }: { title: string; note: string; rows: Row[] | null; label: (k: string) => React.ReactNode }) {
  const data = rows ? pivotFunnel(rows).sort((a, b) => b.view - a.view) : [];
  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="note" style={{ marginTop: 0 }}>{note}</p>
      {rows == null ? <p className="note">Nie udało się pobrać tego raportu (szczegóły na dole strony).</p> : data.length === 0 ? <p className="note">Brak danych – wymiar zbiera wartości od 9 grudnia 2026, w raportach pojawia się po 24–48 godzinach.</p> : (
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Wartość</th><th className="r">Obejrzeli</th><th className="r">Rezerwacja</th><th className="r">Płatność</th><th className="r">Zakupy</th><th className="r">Konwersja</th><th className="r">Przychód</th></tr></thead>
          <tbody>{data.map((r) => (
            <tr key={r.key}><td>{label(r.key)}</td><td className="r">{num(r.view)}</td><td className="r">{num(r.cart)}</td><td className="r">{num(r.checkout)}</td><td className="r">{num(r.purchase)}</td><td className="r"><b>{pct(r.buyers, r.view)}</b></td><td className="r">{pln(r.revenue)}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </section>
  );
}

const themeLabel = (k: string) => (k in THEME_LABEL ? THEME_LABEL[k as Theme] : k === "(not set)" ? "nieznany" : k);
const variantLabel = (k: string) => (k in THEME_LABEL ? <>{THEME_LABEL[k as Theme]}{k === "light" && <span className="sub">kontrolny</span>}</> : k === "(not set)" || k === "" ? "poza testem (wcześniej sam wybrał wygląd)" : k);

async function dbSales(from: string, to: string) {
  const off = (iso: string) => {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" }).formatToParts(new Date(iso + "T12:00:00Z")).find((x) => x.type === "timeZoneName")?.value ?? "GMT+01:00";
    return p.replace("GMT", "") || "+00:00";
  };
  const { data } = await db().from("orders").select("total_grosze").eq("status", "paid").eq("source", "online")
    .gte("paid_at", `${from}T00:00:00${off(from)}`).lte("paid_at", `${to}T23:59:59.999${off(to)}`);
  const rows = (data ?? []) as { total_grosze: number }[];
  return { orders: rows.length, revenue: rows.reduce((s, r) => s + r.total_grosze, 0) };
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ zakres?: string; od?: string; do?: string; odswiez?: string }> }) {
  const sp = await searchParams;
  const t = today();
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
  const custom = valid(sp.od);
  const preset = custom ? null : (PRESETS.find((p) => p[0] === sp.zakres)?.[0] ?? "28");
  const to = custom ? (valid(sp.do) && sp.do! <= t ? sp.do! : t) : t;
  const from = custom ? (custom <= to ? custom : to) : minus(t, Number(preset) - 1);
  const range = makeRange(from, to);

  const head = (
    <div className="adm-head">
      <div>
        <h1>Analityka</h1>
        <p style={{ maxWidth: 760 }}>Ruch i sprzedaż online z Google Analytics 4: lejek zakupu, źródła wejść, miasta, urządzenia oraz motyw i wariant testu A/B.</p>
      </div>
      <form className="filters" method="get" style={{ margin: 0, alignItems: "center" }}>
        <div className="seg" role="group" aria-label="Okres">
          {PRESETS.map(([v, l]) => <Link key={v} href={`?zakres=${v}`} className="btn sm" aria-current={preset === v ? "true" : undefined} style={{ border: 0, borderRadius: 0, background: preset === v ? "var(--ink)" : "none", color: preset === v ? "var(--bg)" : "var(--ink)" }}>{l}</Link>)}
        </div>
        <label htmlFor="od" style={{ margin: 0 }}>od</label>
        <input id="od" name="od" type="date" defaultValue={custom ?? from} max={t} />
        <label htmlFor="do" style={{ margin: 0 }}>do</label>
        <input id="do" name="do" type="date" defaultValue={to} max={t} />
        <button className="btn sm">Pokaż</button>
      </form>
    </div>
  );

  if (!ga4Configured()) return <>{head}<Setup /></>;

  let rep: Report;
  try {
    rep = await ga4Report(range, sp.odswiez === "1");
  } catch (e) {
    return <>{head}<section className="card"><h2>Nie udało się pobrać danych z Google Analytics</h2><p className="note">{(e as Error).message}</p><Setup short /></section></>;
  }
  const own = await dbSales(from, to);
  const [users, sessions, purchases, revenue, engagement] = rep.totals.cur;
  const prev = rep.totals.prev;
  const f = rep.funnel;
  const first = f.view_item.users;

  return (
    <>
      {head}
      <p className="note" style={{ marginTop: -6 }}>
        {plDate(range.from)} – {plDate(range.to)} ({range.days} dni), porównanie z {plDate(range.prevFrom)} – {plDate(range.prevTo)}.
        Dane z {new Date(rep.fetchedAt).toLocaleTimeString("pl-PL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })} (odświeżane co 5 min) · <Link href={`?${new URLSearchParams({ ...(custom ? { od: from, do: to } : { zakres: preset! }), odswiez: "1" })}`}>odśwież teraz</Link>
      </p>

      <div className="stats">
        <div className="stat"><b>{rep.realtime == null ? "—" : num(rep.realtime)}</b><span>teraz na stronie (30 min)</span></div>
        <div className="stat"><b>{num(users)}</b><span>użytkownicy<Delta cur={users} prev={prev[0]} /></span></div>
        <div className="stat"><b>{num(sessions)}</b><span>sesje<Delta cur={sessions} prev={prev[1]} /></span></div>
        <div className="stat"><b>{num(purchases)}</b><span>zakupy<Delta cur={purchases} prev={prev[2]} /></span></div>
        <div className="stat"><b>{pln(revenue)}</b><span>przychód w GA4<Delta cur={revenue} prev={prev[3]} /></span></div>
        <div className="stat"><b>{pct(purchases, sessions)}</b><span>konwersja sesji</span></div>
        <div className="stat"><b>{purchases ? pln(revenue / purchases) : "—"}</b><span>średnie zamówienie</span></div>
        <div className="stat"><b>{pct(engagement, 1)}</b><span>zaangażowane sesje</span></div>
      </div>

      <div className="grid2">
        <section className="card">
          <h2>Dzień po dniu</h2>
          <GaDailyChart days={rep.daily} />
        </section>
        <section className="card">
          <h2>Lejek zakupu</h2>
          <p className="note" style={{ marginTop: 0 }}>Liczba osób na każdym kroku i ile z nich przeszło dalej.</p>
          <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>
            {FUNNEL.map((e, i) => {
              const v = f[e].users, before = i ? f[FUNNEL[i - 1]].users : v;
              return (
                <li key={e}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <span>{STEP[e]}</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}><b>{num(v)}</b> <span className="note">{i ? `${pct(v, before)} z poprzedniego kroku` : "osób"}</span></span>
                  </div>
                  <div style={{ height: 10, borderRadius: 4, background: "color-mix(in srgb,var(--ink) 6%,transparent)", marginTop: 4 }}>
                    <div style={{ width: first ? `${Math.max((v / first) * 100, v ? 1 : 0)}%` : 0, height: "100%", borderRadius: 4, background: "var(--plan)" }} />
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="note" style={{ marginBottom: 0 }}>Od obejrzenia do zakupu: <b style={{ color: "var(--ink)" }}>{pct(f.purchase.users, first)}</b>.</p>
          <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "14px 0" }} />
          <p className="note" style={{ margin: 0 }}>
            Dla porównania system biletowy: <b style={{ color: "var(--ink)" }}>{own.orders}</b> opłaconych zamówień online za <b style={{ color: "var(--ink)" }}>{zl(own.revenue)}</b>.
            {own.orders > 0 && <> GA4 widzi {pct(purchases, own.orders)} z nich – reszta to osoby, które nie zgodziły się na statystyki.</>}
          </p>
        </section>
      </div>

      <div style={{ marginTop: 16, display: "grid", gap: 16 }}>
        <SplitTable title="Wariant testu A/B" note="Wariant wylosowany przy pierwszej wizycie. Pełny raport z istotnością statystyczną: zakładka Test wyglądu." rows={rep.byVariant} label={variantLabel} />
        <SplitTable title="Motyw przy wejściu na stronę" note="Wygląd włączony w chwili otwarcia strony – także u osób spoza testu, które same wybrały motyw wcześniej." rows={rep.byTheme} label={themeLabel} />
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Koncerty</h2>
        {rep.items.length === 0 ? <p className="note">Brak danych w tym okresie.</p> : (
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>Koncert</th><th className="r">Wyświetlenia</th><th className="r">Miejsca w koszyku</th><th className="r">Sprzedane bilety</th><th className="r">Przychód</th></tr></thead>
            <tbody>{rep.items.map((r) => <tr key={r.d[0]}><td>{r.d[0]}</td><td className="r">{num(r.m[0])}</td><td className="r">{num(r.m[1])}</td><td className="r">{num(r.m[2])}</td><td className="r">{pln(r.m[3])}</td></tr>)}</tbody>
          </table></div>
        )}
      </section>

      <div className="grid2" style={{ marginTop: 16 }}>
        <TopTable title="Skąd przychodzą" head="Źródło / medium" rows={rep.sources} label={(s) => (s === "(direct) / (none)" ? "wejścia bezpośrednie" : s)} />
        <TopTable title="Miasta" head="Miasto" rows={rep.cities} label={(s) => CITY[s] ?? s} />
        <TopTable title="Urządzenia" head="Urządzenie" rows={rep.devices} label={(s) => DEVICE[s] ?? s} />
        <section className="card">
          <h2>Jak czytać te dane</h2>
          <ul className="note" style={{ paddingLeft: 18, marginTop: 0, lineHeight: 1.6 }}>
            <li>GA4 liczy tylko osoby, które kliknęły „Akceptuję statystyki” w banerze zgody, więc liczby są niższe niż w systemie biletowym. Do rozliczeń używaj zakładek Zamówienia i Plan sprzedaży.</li>
            <li>Dane w GA4 pojawiają się z opóźnieniem do kilku godzin; „teraz na stronie” jest na żywo.</li>
            <li>Strzałki ▲▼ porównują z poprzednim okresem tej samej długości.</li>
            <li>Konwersja wariantu = kupujący ÷ osoby, które obejrzały koncert.</li>
          </ul>
          <p className="note" style={{ marginBottom: 0 }}><a href={`https://analytics.google.com/analytics/web/#/p${GA4_PROPERTY_ID}/reports/intelligenthome`} target="_blank" rel="noreferrer">Otwórz pełne raporty w Google Analytics ↗</a></p>
        </section>
      </div>

      {rep.errors.length > 0 && (
        <details style={{ marginTop: 16 }}><summary className="note">Część raportów się nie wczytała ({rep.errors.length})</summary>
          <ul className="note">{rep.errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </details>
      )}
    </>
  );
}

function Setup({ short }: { short?: boolean }) {
  const email = ga4ServiceEmail();
  return (
    <section className="card" style={{ maxWidth: 820 }}>
      {!short && <h2>Połącz panel z Google Analytics</h2>}
      <ol style={{ paddingLeft: 20, lineHeight: 1.7, margin: 0 }}>
        <li>W Google Cloud włącz <b>Google Analytics Data API</b> i utwórz konto usługi (service account).</li>
        <li>Utwórz dla niego klucz w formacie JSON.</li>
        <li>W Vercel → Settings → Environment Variables dodaj <code>GA4_CREDENTIALS</code> z całą zawartością pliku JSON i wdróż ponownie.</li>
        <li>W GA4 → Administracja → Zarządzanie dostępem do usługi dodaj adres konta usługi {email ? <code>{email}</code> : "(kończy się na .iam.gserviceaccount.com)"} z rolą <b>Wyświetlający</b>.</li>
      </ol>
      <p className="note" style={{ marginBottom: 0 }}>Usługa GA4: {GA4_PROPERTY_ID} ({SHOP_DOMAIN}). Panel tylko czyta raporty – nic nie zmienia w Google Analytics.</p>
    </section>
  );
}
