import { db } from "@/lib/db";
import { verdict } from "@/lib/admin/abstats";
import { abEnabled, THEME_LABEL, type Theme } from "@/lib/theme";
import { zl } from "@/lib/format";

export const metadata = { title: "Test wyglądu" };

type Row = { variant: Theme; visitors: number; holds: number; switches: number; orders: number; tickets: number; revenue: number; theme_orders: number; theme_revenue: number };
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toLocaleString("pl-PL", { maximumFractionDigits: 2 })}%` : "—");
const SW: Record<Theme, string> = { light: "#f7f3ec", pantone: "linear-gradient(135deg,#86cfcb,#2d7f8f)", dark: "#0b0a09" };

export default async function AbPage({ searchParams }: { searchParams: Promise<{ od?: string }> }) {
  const { od } = await searchParams;
  const from = od && /^\d{4}-\d{2}-\d{2}$/.test(od) ? od : null;
  const { data, error } = await db().rpc("admin_theme_report", { p_from: from });
  if (error) throw error;
  const rows = data as Row[];
  const ctl = rows.find((r) => r.variant === "light")!;
  const tot = rows.reduce((t, r) => ({ v: t.v + r.visitors, o: t.o + r.orders, r: t.r + r.revenue }), { v: 0, o: 0, r: 0 });

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Test wyglądu strony</h1>
          <p style={{ maxWidth: 780 }}>
            Każda nowa osoba, która sama nie wybrała wyglądu, dostaje losowo jeden z trzech wariantów: <b>jasny</b>, <b>Pantone 2027 (Aqua Splash)</b> albo <b>ciemny</b>.
            Porównujemy, przy którym wariancie ludzie częściej rezerwują miejsca i kupują bilety. Test jest {abEnabled() ? <b>włączony</b> : <b>wyłączony</b>}.
          </p>
        </div>
        <form className="filters" method="get" style={{ margin: 0 }}>
          <label htmlFor="od" style={{ margin: 0, alignSelf: "center" }}>Od dnia</label>
          <input id="od" name="od" type="date" defaultValue={from ?? ""} />
          <button className="btn sm">Pokaż</button>
        </form>
      </div>

      <div className="stats">
        <div className="stat"><b>{tot.v.toLocaleString("pl-PL")}</b><span>odwiedzających w teście</span></div>
        <div className="stat"><b>{tot.o}</b><span>opłaconych zamówień online w teście</span></div>
        <div className="stat"><b>{pct(tot.o, tot.v)}</b><span>średnia konwersja</span></div>
        <div className="stat"><b>{zl(tot.r)}</b><span>przychód w teście</span></div>
      </div>

      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr>
            <th>Wariant</th><th className="r">Odwiedzający</th><th className="r">Rezerwacje miejsc</th><th className="r">% rezerwacji</th>
            <th className="r">Zamówienia</th><th className="r">Konwersja</th><th className="r">Bilety</th><th className="r">Przychód</th><th className="r">Przychód / os.</th><th>Wynik vs jasny</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const vd = r.variant === "light" ? null : verdict(r.orders, r.visitors, ctl.orders, ctl.visitors);
              return (
                <tr key={r.variant}>
                  <td><span className="sw" style={{ background: SW[r.variant], border: "1px solid var(--line)", marginRight: 8 }} />{THEME_LABEL[r.variant]}{r.variant === "light" && <span className="sub">wariant kontrolny</span>}</td>
                  <td className="r">{r.visitors.toLocaleString("pl-PL")}</td>
                  <td className="r">{r.holds}</td>
                  <td className="r">{pct(r.holds, r.visitors)}</td>
                  <td className="r">{r.orders}</td>
                  <td className="r"><b>{pct(r.orders, r.visitors)}</b></td>
                  <td className="r">{r.tickets}</td>
                  <td className="r">{zl(r.revenue)}</td>
                  <td className="r">{r.visitors ? zl(Math.round(r.revenue / r.visitors)) : "—"}</td>
                  <td>{!vd ? "—" : vd.v === "too_little" ? <span className="badge">za mało danych</span> : vd.v === "no_difference" ? <span className="badge">brak istotnej różnicy</span> : vd.v === "better" ? <span className="badge b-paid">▲ lepszy (p={vd.p!.toFixed(3)})</span> : <span className="badge b-conflict">▼ gorszy (p={vd.p!.toFixed(3)})</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid2" style={{ marginTop: 20 }}>
        <section className="card">
          <h2>Wygląd w chwili zakupu</h2>
          <p className="note" style={{ marginTop: 0 }}>Część osób zmienia wygląd przełącznikiem. Tu widać, który motyw był włączony, gdy kupowały.</p>
          <table className="tbl">
            <thead><tr><th>Motyw</th><th className="r">Zmiany na ten motyw</th><th className="r">Zamówienia</th><th className="r">Przychód</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.variant}><td>{THEME_LABEL[r.variant]}</td><td className="r">{r.switches}</td><td className="r">{r.theme_orders}</td><td className="r">{zl(r.theme_revenue)}</td></tr>)}</tbody>
          </table>
        </section>
        <section className="card">
          <h2>Jak czytać wynik</h2>
          <ul className="note" style={{ paddingLeft: 18, marginTop: 0, lineHeight: 1.6 }}>
            <li><b>Konwersja</b> = opłacone zamówienia ÷ odwiedzający danego wariantu.</li>
            <li>Werdykt „lepszy/gorszy” pojawia się dopiero przy co najmniej 100 odwiedzających w każdym wariancie i 10 zamówieniach, gdy różnica jest istotna statystycznie (p &lt; 0,05).</li>
            <li>Odwiedzający liczony jest raz dziennie na przeglądarkę. Boty i panel nie są liczone. Nie zbieramy danych osobowych ani ciasteczek – tylko dzienne sumy.</li>
            <li>Grupy i bileterie nie wchodzą do testu – liczy się tylko sprzedaż online.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
