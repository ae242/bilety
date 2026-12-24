"use client";
import { useState } from "react";

export type ShipOption = { code: "paczkomat" | "kurier"; name: string; price_grosze: number };
export type DeliveryValue =
  | { method: "email" }
  | { method: "paczkomat"; locker: string }
  | { method: "kurier"; street: string; postcode: string; city: string };

const zl = (g: number) => (g / 100).toLocaleString("pl-PL", { minimumFractionDigits: g % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " zł";

/**
 * Sposób dostawy: e-bilet (opcjonalnie), Paczkomat InPost albo kurier. Pola mają atrybuty name (ship_*),
 * więc formularz odczyta je przez FormData – patrz deliveryFromForm().
 */
export default function DeliveryFields({ options, allowEmail, emailLabel, onMethod }: {
  options: ShipOption[]; allowEmail?: boolean; emailLabel?: string; onMethod?: (code: string, price: number) => void;
}) {
  const [m, setM] = useState<string>(allowEmail ? "email" : options[0]?.code ?? "paczkomat");
  const pick = (code: string, price: number) => { setM(code); onMethod?.(code, price); };
  return (
    <fieldset className="ship">
      <legend>{allowEmail ? "Rodzaj biletu" : "Dostawa"}</legend>
      {allowEmail && (
        <label className="ship-opt"><input type="radio" name="ship_method" value="email" checked={m === "email"} onChange={() => pick("email", 0)} />
          <span><b>{emailLabel ?? "E-bilet PDF"}</b><small>mailem od razu po płatności · bez dopłaty</small></span></label>
      )}
      {options.map((o) => (
        <label key={o.code} className="ship-opt"><input type="radio" name="ship_method" value={o.code} checked={m === o.code} onChange={() => pick(o.code, o.price_grosze)} />
          <span><b>{allowEmail ? `Bilet kolekcjonerski – ${o.code === "paczkomat" ? "Paczkomat InPost" : "kurier"}` : o.name}</b><small>{allowEmail ? "drukowany bilet wysyłamy pocztą · " : ""}dostawa {zl(o.price_grosze)}</small></span></label>
      ))}
      {m === "paczkomat" && <>
        <label htmlFor="ship_locker">Kod Paczkomatu</label>
        <input id="ship_locker" name="ship_locker" type="text" required pattern="[A-Za-z]{3}[0-9]{1,3}[A-Za-z]{0,3}" placeholder="np. WRO01M" autoCapitalize="characters" maxLength={12} />
        <p className="note" style={{ margin: "2px 0 0" }}>Kod znajdziesz na <a href="https://inpost.pl/znajdz-paczkomat" target="_blank" rel="noreferrer">mapie Paczkomatów InPost</a> (np. WRO01M). Powiadomienie o paczce przyjdzie SMS-em na podany telefon.</p>
      </>}
      {m === "kurier" && <>
        <label htmlFor="ship_street">Ulica i numer</label><input id="ship_street" name="ship_street" type="text" required minLength={3} autoComplete="street-address" />
        <div className="ship-row">
          <div><label htmlFor="ship_postcode">Kod pocztowy</label><input id="ship_postcode" name="ship_postcode" type="text" required pattern="\d{2}-\d{3}" placeholder="00-000" autoComplete="postal-code" inputMode="numeric" /></div>
          <div><label htmlFor="ship_city">Miejscowość</label><input id="ship_city" name="ship_city" type="text" required minLength={2} autoComplete="address-level2" /></div>
        </div>
      </>}
    </fieldset>
  );
}

export function deliveryFromForm(f: FormData): DeliveryValue {
  const m = String(f.get("ship_method") ?? "email");
  if (m === "paczkomat") return { method: "paczkomat", locker: String(f.get("ship_locker") ?? "").trim().toUpperCase() };
  if (m === "kurier") return { method: "kurier", street: String(f.get("ship_street") ?? "").trim(), postcode: String(f.get("ship_postcode") ?? "").trim(), city: String(f.get("ship_city") ?? "").trim() };
  return { method: "email" };
}
