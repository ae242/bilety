"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

type P = { slug: string; title: string; artist: string; description: string | null; price_grosze: number; stock: number | null; active: boolean };
type S = { code: "paczkomat" | "kurier"; name: string; price_grosze: number; active: boolean };
const toZl = (g: number) => (g / 100).toFixed(2).replace(".", ",").replace(",00", "");
const num = (s: string) => Number(s.replace(/\s/g, "").replace(",", "."));

/** Płyty (cena, stan, opis, widoczność w sprzedaży) i koszty dostawy. */
export default function ShopAdmin({ products, shipping, bundle }: { products: P[]; shipping: S[]; bundle: { price_grosze: number; active: boolean } | null }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pr, setPr] = useState(products.map((p) => ({ ...p, price: toZl(p.price_grosze), st: p.stock == null ? "" : String(p.stock), desc: p.description ?? "" })));
  const [sh, setSh] = useState(shipping.map((s) => ({ ...s, price: toZl(s.price_grosze) })));

  async function saveP(i: number) {
    const p = pr[i]; const v = num(p.price);
    if (!Number.isFinite(v) || v < 0) { setMsg({ t: `Sprawdź cenę: ${p.title}.` }); return; }
    if (p.st !== "" && !(Number.isInteger(Number(p.st)) && Number(p.st) >= 0)) { setMsg({ t: "Stan magazynu: liczba sztuk albo puste (bez limitu)." }); return; }
    setBusy(true); setMsg(null);
    const r = await api("/api/admin/shop", "POST", { action: "product", slug: p.slug, price_grosze: Math.round(v * 100), stock: p.st === "" ? null : Number(p.st), active: p.active, description: p.desc.trim() || null });
    setBusy(false);
    setMsg(r.ok ? { t: `Zapisano: ${p.artist} – ${p.title}.`, ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }
  const [bu, setBu] = useState({ price: bundle ? toZl(bundle.price_grosze) : "", active: bundle?.active ?? false });
  async function saveB() {
    const v = num(bu.price);
    if (!Number.isFinite(v) || v <= 0) { setMsg({ t: "Sprawdź cenę zestawu." }); return; }
    setBusy(true); setMsg(null);
    const r = await api("/api/admin/shop", "POST", { action: "bundle", price_grosze: Math.round(v * 100), active: bu.active });
    setBusy(false);
    setMsg(r.ok ? { t: "Zapisano zestaw.", ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }
  async function saveS(i: number) {
    const s = sh[i]; const v = num(s.price);
    if (!Number.isFinite(v) || v < 0) { setMsg({ t: `Sprawdź koszt: ${s.name}.` }); return; }
    setBusy(true); setMsg(null);
    const r = await api("/api/admin/shop", "POST", { action: "shipping", code: s.code, price_grosze: Math.round(v * 100), active: s.active });
    setBusy(false);
    setMsg(r.ok ? { t: `Zapisano: ${s.name}.`, ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }

  return (
    <>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      <h2 className="adm-h2">Płyty</h2>
      <div className="card" style={{ padding: 0, overflowX: "auto" }}>
        <table className="tbl cat-edit">
          <thead><tr><th>Płyta</th><th>Opis (krótki, widać w Google)</th><th className="r">Cena (zł)</th><th className="r">Na stanie</th><th>W sprzedaży</th><th /></tr></thead>
          <tbody>{pr.map((p, i) => (
            <tr key={p.slug}>
              <td><b>{p.artist}</b><br />{p.title}</td>
              <td style={{ minWidth: 260 }}><input type="text" aria-label="Opis" maxLength={600} value={p.desc} onChange={(e) => setPr((x) => x.map((y, j) => (j === i ? { ...y, desc: e.target.value } : y)))} /></td>
              <td className="r"><input type="text" inputMode="decimal" aria-label="Cena" value={p.price} onChange={(e) => setPr((x) => x.map((y, j) => (j === i ? { ...y, price: e.target.value } : y)))} style={{ width: 80, textAlign: "right" }} /></td>
              <td className="r"><input type="text" inputMode="numeric" aria-label="Stan magazynu" placeholder="bez limitu" value={p.st} onChange={(e) => setPr((x) => x.map((y, j) => (j === i ? { ...y, st: e.target.value } : y)))} style={{ width: 90, textAlign: "right" }} /></td>
              <td><label className="check" style={{ margin: 0 }}><input type="checkbox" checked={p.active} onChange={(e) => setPr((x) => x.map((y, j) => (j === i ? { ...y, active: e.target.checked } : y)))} />tak</label></td>
              <td><button type="button" className="btn sm" disabled={busy} onClick={() => saveP(i)}>Zapisz</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="note">Płyta z odznaczonym „W sprzedaży” jest widoczna na /plyty z dopiskiem „Wkrótce w sprzedaży”. Stan magazynu zmniejsza się po każdej opłaconej płycie; przy zerze płyta jest „Wyprzedana”.</p>

      {bundle && <>
        <h2 className="adm-h2" style={{ marginTop: 26 }}>Zestaw obu płyt</h2>
        <div className="card row" style={{ padding: 16, gap: 14, flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>Cena zestawu (zł)
            <input type="text" inputMode="decimal" value={bu.price} onChange={(e) => setBu({ ...bu, price: e.target.value })} style={{ width: 90, textAlign: "right" }} /></label>
          <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={bu.active} onChange={(e) => setBu({ ...bu, active: e.target.checked })} />aktywny</label>
          <button type="button" className="btn sm" disabled={busy} onClick={saveB}>Zapisz</button>
        </div>
        <p className="note">Po dodaniu obu płyt do koszyka klient płaci cenę zestawu. Działa tylko, gdy obie płyty są w sprzedaży, a cena zestawu jest niższa niż suma cen.</p>
      </>}

      <h2 className="adm-h2" style={{ marginTop: 26 }}>Koszty dostawy</h2>
      <div className="card" style={{ padding: 0, overflowX: "auto" }}>
        <table className="tbl cat-edit">
          <thead><tr><th>Sposób</th><th className="r">Koszt (zł brutto)</th><th>Dostępny</th><th /></tr></thead>
          <tbody>{sh.map((s, i) => (
            <tr key={s.code}>
              <td>{s.name}</td>
              <td className="r"><input type="text" inputMode="decimal" aria-label={`Koszt: ${s.name}`} value={s.price} onChange={(e) => setSh((x) => x.map((y, j) => (j === i ? { ...y, price: e.target.value } : y)))} style={{ width: 80, textAlign: "right" }} /></td>
              <td><label className="check" style={{ margin: 0 }}><input type="checkbox" checked={s.active} onChange={(e) => setSh((x) => x.map((y, j) => (j === i ? { ...y, active: e.target.checked } : y)))} />tak</label></td>
              <td><button type="button" className="btn sm" disabled={busy} onClick={() => saveS(i)}>Zapisz</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="note">Te same koszty obowiązują przy płytach i przy biletach kolekcjonerskich. Zmiana dotyczy nowych zamówień.</p>
    </>
  );
}
