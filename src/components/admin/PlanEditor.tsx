"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { proposePlan, type PlanRow } from "@/lib/admin/plan";
import { api } from "./api";

type Props = { eventId: string; concert: string; today: string; salesStart: string | null; rows: PlanRow[]; sellable: number; avgPriceGrosze: number; startOpen?: boolean };
type Edit = { date: string; tickets: string; revenue: string; note: string };

const toEdit = (r: PlanRow): Edit => ({ date: r.date, tickets: String(r.tickets), revenue: (r.revenue_grosze / 100).toFixed(0), note: r.note ?? "" });

export default function PlanEditor(p: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(!!p.startOpen);
  const [start, setStart] = useState(p.salesStart ?? p.today);
  const [rows, setRows] = useState<Edit[]>(p.rows.map(toEdit));
  const [pct, setPct] = useState(90);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return <button className="btn sm ghost" onClick={() => setOpen(true)}>Edytuj plan</button>;

  const set = (i: number, k: keyof Edit, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const propose = () => {
    const tickets = Math.round((p.sellable * pct) / 100);
    setRows(proposePlan({ start, concert: p.concert, tickets, avgPriceGrosze: p.avgPriceGrosze }).map(toEdit));
    setMsg({ t: `Wstawiono propozycję: ${tickets} biletów (${pct}% z ${p.sellable} miejsc w sprzedaży) do dnia przed koncertem. Popraw liczby i zapisz.`, ok: true });
  };

  async function save() {
    const clean = rows.filter((r) => r.date).map((r) => ({
      date: r.date, tickets: Math.max(0, Math.round(Number(r.tickets) || 0)),
      revenue_grosze: Math.max(0, Math.round(Number(String(r.revenue).replace(/\s/g, "").replace(",", ".")) * 100) || 0), note: r.note.trim() || null,
    })).sort((a, b) => a.date.localeCompare(b.date));
    if (new Set(clean.map((r) => r.date)).size !== clean.length) { setMsg({ t: "Każda data może wystąpić w planie tylko raz." }); return; }
    if (clean.some((r, i) => i && r.tickets < clean[i - 1].tickets)) { setMsg({ t: "Plan jest narastający – liczba biletów nie może maleć w kolejnych datach." }); return; }
    setBusy(true); setMsg(null);
    const r = await api(`/api/admin/plan/${p.eventId}`, "PUT", { salesStart: start || null, rows: clean });
    setBusy(false);
    setMsg(r.ok ? { t: "Plan zapisany.", ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }

  return (
    <div className="card" style={{ marginTop: 14 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h3 style={{ margin: 0, fontSize: 22 }}>Edycja planu</h3>
        <button className="btn sm ghost" onClick={() => setOpen(false)}>Zamknij</button>
      </div>
      <p className="note">Wartości są <b>narastające</b> – ile biletów i przychodu łącznie (online + grupy + bileterie) ma być sprzedane do danej daty. Między datami plan rośnie liniowo od dnia startu (0).</p>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      <div className="toolbar">
        <label htmlFor={`st-${p.eventId}`} style={{ margin: 0 }}>Start sprzedaży</label>
        <input id={`st-${p.eventId}`} type="date" value={start} onChange={(e) => setStart(e.target.value)} style={{ width: "auto", minHeight: 38 }} />
        <span className="grow" />
        <label htmlFor={`pct-${p.eventId}`} style={{ margin: 0 }}>Cel: % z {p.sellable} miejsc</label>
        <input id={`pct-${p.eventId}`} type="number" min={10} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value) || 0)} style={{ width: 80, minHeight: 38 }} />
        <button className="btn sm ghost" onClick={propose}>Wstaw propozycję planu</button>
      </div>
      <div className="tbl-wrap">
        <table className="tbl ptbl">
          <thead><tr><th>Do dnia</th><th className="r">Bilety (narastająco)</th><th className="r">Przychód zł (narastająco)</th><th>Uwagi</th><th /></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td><input aria-label="Data" type="date" value={r.date} onChange={(e) => set(i, "date", e.target.value)} /></td>
                <td className="r"><input aria-label="Bilety" type="number" min={0} value={r.tickets} onChange={(e) => set(i, "tickets", e.target.value)} style={{ width: 110, textAlign: "right" }} /></td>
                <td className="r"><input aria-label="Przychód" type="text" inputMode="decimal" value={r.revenue} onChange={(e) => set(i, "revenue", e.target.value)} style={{ width: 130, textAlign: "right" }} /></td>
                <td><input aria-label="Uwagi" type="text" value={r.note} onChange={(e) => set(i, "note", e.target.value)} placeholder="np. start kampanii, Black Friday" /></td>
                <td><button className="btn sm ghost" aria-label="Usuń wiersz" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>×</button></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="empty">Brak punktów planu. Dodaj wiersz albo wstaw propozycję.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn sm ghost" onClick={() => setRows((rs) => [...rs, { date: "", tickets: rs.at(-1)?.tickets ?? "0", revenue: rs.at(-1)?.revenue ?? "0", note: "" }])}>+ Dodaj datę</button>
        <button className="btn sm" disabled={busy} onClick={save}>{busy ? "Zapisuję…" : "Zapisz plan"}</button>
      </div>
    </div>
  );
}
