"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

type Cat = { code: string; name: string; description: string | null; color: string; price_grosze: number; seats: number };
type Row = { code?: string; name: string; description: string; color: string; price: string; seats: number };

const toZl = (g: number) => (g / 100).toFixed(2).replace(".", ",").replace(",00", "");
const PALETTE = ["#ff5d52", "#4dc3ff", "#c49bff", "#e3d35b", "#7be38b", "#ff9f43", "#f78fb3", "#2ec4b6", "#a0a0a0"];

/** Lista kategorii cen wydarzenia: nazwa, opis (co obejmuje), kolor na planie, cena. Nowe kategorie przypisuje się na planie poniżej. */
export default function CategoryEditor({ eventId, categories }: { eventId: string; categories: Cat[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(categories.map((c) => ({ code: c.code, name: c.name, description: c.description ?? "", color: c.color, price: toZl(c.price_grosze), seats: c.seats })));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const set = (i: number, k: keyof Row, v: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  async function save() {
    const out = [];
    for (const r of rows) {
      const v = Number(r.price.replace(/\s/g, "").replace(",", "."));
      if (!r.name.trim()) { setMsg({ t: "Każda kategoria musi mieć nazwę." }); return; }
      if (!Number.isFinite(v) || v < 0) { setMsg({ t: `Sprawdź cenę: ${r.name}.` }); return; }
      out.push({ code: r.code, name: r.name.trim(), description: r.description.trim() || null, color: r.color, price_grosze: Math.round(v * 100) });
    }
    setBusy(true); setMsg(null);
    const res = await api(`/api/admin/events/${eventId}/categories`, "POST", { action: "save", categories: out });
    setBusy(false);
    setMsg(res.ok ? { t: "Zapisano kategorie. Nowe kategorie przypisz do miejsc na planie poniżej.", ok: true } : { t: res.message });
    if (res.ok) router.refresh();
  }
  async function remove(i: number) {
    const r = rows[i];
    if (!r.code) { setRows((x) => x.filter((_, j) => j !== i)); return; }
    if (!confirm(`Usunąć kategorię „${r.name}”?`)) return;
    setBusy(true); setMsg(null);
    const res = await api(`/api/admin/events/${eventId}/categories`, "POST", { action: "delete", code: r.code });
    setBusy(false);
    if (res.ok) { setRows((x) => x.filter((_, j) => j !== i)); setMsg({ t: "Usunięto kategorię.", ok: true }); router.refresh(); }
    else setMsg({ t: res.message });
  }

  return (
    <div className="card" style={{ padding: 16 }}>
      <table className="tbl cat-edit">
        <thead><tr><th>Kolor</th><th>Nazwa</th><th>Co obejmuje <span className="note">(widać na stronie)</span></th><th className="r">Cena (zł)</th><th className="r">Miejsc</th><th /></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.code ?? `n${i}`}>
            <td><input type="color" aria-label={`Kolor: ${r.name}`} value={r.color} onChange={(e) => set(i, "color", e.target.value)} /></td>
            <td><input type="text" aria-label="Nazwa" maxLength={60} value={r.name} onChange={(e) => set(i, "name", e.target.value)} /></td>
            <td><input type="text" aria-label="Opis" maxLength={200} value={r.description} placeholder="np. parter, rzędy I–X" onChange={(e) => set(i, "description", e.target.value)} /></td>
            <td className="r"><input type="text" inputMode="decimal" aria-label={`Cena: ${r.name}`} value={r.price} onChange={(e) => set(i, "price", e.target.value)} style={{ width: 90, textAlign: "right" }} /></td>
            <td className="r">{r.code ? r.seats : "nowa"}</td>
            <td className="r"><button type="button" className="btn sm ghost" disabled={busy || r.seats > 0} title={r.seats > 0 ? "Najpierw przypisz jej miejsca do innej kategorii" : "Usuń"} onClick={() => remove(i)}>Usuń</button></td>
          </tr>
        ))}</tbody>
      </table>
      <div className="row" style={{ marginTop: 12 }}>
        <button type="button" className="btn sm ghost" disabled={rows.length >= 20} onClick={() => setRows((r) => [...r, { name: `Kategoria ${r.length + 1}`, description: "", color: PALETTE[r.length % PALETTE.length], price: "0", seats: 0 }])}>+ Dodaj kategorię</button>
        <button type="button" className="btn sm" disabled={busy} onClick={save}>Zapisz kategorie</button>
      </div>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status" style={{ marginTop: 10 }}>{msg.t}</div>}
      <p className="note" style={{ margin: "10px 0 0" }}>Zmiana ceny obowiązuje nowe zamówienia. Opłacone bilety zachowują swoją cenę. Cenę ulgową i zaplanowaną zmianę ceny ustawisz w „Termin, sprzedaż i ceny” na liście wydarzeń.</p>
    </div>
  );
}
