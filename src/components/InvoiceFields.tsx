"use client";
import { useState } from "react";
import { nipValid } from "@/lib/format";

/** Pola „Chcę fakturę” w formularzu zamówienia. Nazwy pól: inv, inv_kind, inv_nip, inv_name, inv_street, inv_postcode, inv_city. */
export default function InvoiceFields() {
  const [on, setOn] = useState(false);
  const [kind, setKind] = useState<"company" | "person">("company");
  const co = kind === "company";
  const [nip, setNip] = useState("");
  const [v, setV] = useState({ name: "", street: "", postcode: "", city: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bad = nip.replace(/\D/g, "").length === 10 && !nipValid(nip);

  async function lookup() {
    if (!nipValid(nip)) { setMsg("Sprawdź NIP – ma 10 cyfr i cyfrę kontrolną."); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/nip/${nip.replace(/\D/g, "")}`);
      const j = await r.json();
      if (!r.ok) setMsg(j.error === "NIP_NOT_FOUND" ? "Nie znaleźliśmy firmy w wykazie podatników VAT – wpisz dane ręcznie." : "Nie udało się pobrać danych – wpisz je ręcznie.");
      else { setV({ name: j.name ?? "", street: j.street ?? "", postcode: j.postcode ?? "", city: j.city ?? "" }); setMsg("Dane z wykazu podatników VAT – sprawdź je przed zapłatą."); }
    } catch { setMsg("Nie udało się pobrać danych – wpisz je ręcznie."); }
    setBusy(false);
  }

  return (
    <div className="inv">
      <div className="check"><input id="inv" name="inv" type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} /><label htmlFor="inv" style={{ margin: 0 }}>Potrzebuję faktury</label></div>
      {on && (
        <div className="inv-fields">
          <div className="inv-kind" role="radiogroup" aria-label="Rodzaj faktury">
            <label><input type="radio" name="inv_kind" value="company" checked={co} onChange={() => setKind("company")} /> Na firmę (NIP)</label>
            <label><input type="radio" name="inv_kind" value="person" checked={!co} onChange={() => setKind("person")} /> Na osobę prywatną</label>
          </div>
          <p className="small muted" style={{ margin: "0 0 8px" }}>{co ? "Zamiast paragonu wystawimy fakturę VAT – przyjdzie w mailu razem z biletami i trafi do KSeF." : "Zamiast paragonu wystawimy fakturę VAT na Twoje imię i nazwisko – przyjdzie w mailu razem z biletami."}</p>
          {co && <>
            <label htmlFor="inv_nip">NIP</label>
            <div className="inv-nip">
              <input id="inv_nip" name="inv_nip" type="text" inputMode="numeric" autoComplete="off" required value={nip} onChange={(e) => setNip(e.target.value)} aria-invalid={bad} placeholder="np. 899-289-93-37" />
              <button type="button" className="btn ghost" style={{ whiteSpace: "nowrap" }} onClick={lookup} disabled={busy}>{busy ? "Szukam…" : "Pobierz dane"}</button>
            </div>
            {bad && <p className="small" style={{ color: "var(--err, #c0392b)", margin: "4px 0 0" }}>Ten NIP ma błędną cyfrę kontrolną.</p>}
            {msg && <p className="small muted" style={{ margin: "4px 0 0" }}>{msg}</p>}
          </>}
          <label htmlFor="inv_name">{co ? "Nazwa firmy" : "Imię i nazwisko"}</label>
          <input id="inv_name" name="inv_name" type="text" required maxLength={300} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete={co ? "organization" : "name"} />
          <label htmlFor="inv_street">Ulica i numer</label>
          <input id="inv_street" name="inv_street" type="text" required={!co} maxLength={200} value={v.street} onChange={(e) => setV({ ...v, street: e.target.value })} autoComplete="address-line1" />
          <div className="inv-row">
            <div><label htmlFor="inv_postcode">Kod pocztowy</label><input id="inv_postcode" name="inv_postcode" type="text" maxLength={12} value={v.postcode} onChange={(e) => setV({ ...v, postcode: e.target.value })} autoComplete="postal-code" /></div>
            <div><label htmlFor="inv_city">Miejscowość</label><input id="inv_city" name="inv_city" type="text" required maxLength={100} value={v.city} onChange={(e) => setV({ ...v, city: e.target.value })} autoComplete="address-level2" /></div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Dane faktury z formularza (albo null, gdy klient nie chce faktury). */
export function invoiceFromForm(f: FormData) {
  if (f.get("inv") !== "on") return null;
  const g = (k: string) => String(f.get(k) ?? "").trim();
  const base = { name: g("inv_name"), street: g("inv_street") || undefined, postcode: g("inv_postcode") || undefined, city: g("inv_city") };
  return f.get("inv_kind") === "person" ? { kind: "person" as const, ...base } : { kind: "company" as const, nip: g("inv_nip"), ...base };
}
