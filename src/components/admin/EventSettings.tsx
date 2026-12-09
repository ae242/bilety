"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

type Cat = { code: string; name: string; price_grosze: number };
const toZl = (g: number) => (g / 100).toFixed(2).replace(".", ",").replace(",00", "");

/** Sprzedaż otwarta/zamknięta, widoczność cen i cennik koncertu (administrator). */
export default function EventSettings({ eventId, city, salesOpen, showPrices, categories }: { eventId: string; city: string; salesOpen: boolean; showPrices: boolean; categories: Cat[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sales, setSales] = useState(salesOpen);
  const [prices, setPrices] = useState(showPrices);
  const [vals, setVals] = useState<Record<string, string>>(Object.fromEntries(categories.map((c) => [c.code, toZl(c.price_grosze)])));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);

  async function save() {
    const parsed: Record<string, number> = {};
    for (const c of categories) {
      const v = Number(String(vals[c.code] ?? "").replace(/\s/g, "").replace(",", "."));
      if (!Number.isFinite(v) || v < 0) { setMsg({ t: `Sprawdź cenę: ${c.name}.` }); return; }
      parsed[c.code] = Math.round(v * 100);
    }
    if (sales && !prices) { setMsg({ t: "Nie można sprzedawać z ukrytymi cenami – włącz też „Pokaż ceny”." }); return; }
    setBusy(true); setMsg(null);
    const r = await api(`/api/admin/events/${eventId}/settings`, "POST", { sales_open: sales, show_prices: prices, prices: parsed });
    setBusy(false);
    setMsg(r.ok ? { t: "Zapisano. Strona sprzedaży odświeży się w ciągu minuty.", ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }

  if (!open) return <button className="btn sm ghost" onClick={() => setOpen(true)}>Ustawienia sprzedaży i ceny</button>;
  return (
    <div className="toolbar" style={{ flexDirection: "column", alignItems: "stretch" }}>
      <b>Ustawienia sprzedaży – {city}</b>
      <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={sales} onChange={(e) => { setSales(e.target.checked); if (e.target.checked) setPrices(true); }} />Sprzedaż otwarta (klienci mogą rezerwować i płacić)</label>
      <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={prices} disabled={sales} onChange={(e) => setPrices(e.target.checked)} />Pokaż ceny na stronie i w danych dla Google</label>
      <table className="tbl" style={{ fontSize: 13.5 }}>
        <thead><tr><th>Kategoria</th><th className="r">Cena (zł)</th></tr></thead>
        <tbody>{categories.map((c) => (
          <tr key={c.code}><td>{c.name}</td><td className="r"><input aria-label={`Cena: ${c.name}`} inputMode="decimal" value={vals[c.code]} onChange={(e) => setVals((v) => ({ ...v, [c.code]: e.target.value }))} style={{ width: 110, textAlign: "right", minHeight: 36 }} /></td></tr>
        ))}</tbody>
      </table>
      <p className="note" style={{ margin: 0 }}>Nowe ceny obowiązują dla nowych zamówień. Opłacone bilety i rezerwacje grupowe zachowują swoje ceny. Ceny w grupach wstępnych liczą się przy potwierdzeniu.</p>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status" style={{ margin: 0 }}>{msg.t}</div>}
      <div className="row"><button className="btn sm" disabled={busy} onClick={save}>Zapisz</button><button className="btn sm ghost" onClick={() => setOpen(false)}>Zamknij</button></div>
    </div>
  );
}
