"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";
import { DEFAULT_ENTRY_NOTE } from "@/lib/format";

type Cat = { code: string; name: string; price_grosze: number; next_price_grosze?: number | null; reduced_price_grosze?: number | null };
type Props = {
  eventId: string; city: string; salesOpen: boolean; showPrices: boolean; categories: Cat[];
  startsAt: string; doorsAt: string | null; collectorEnabled: boolean; salesFrom: string | null; salesEnd: string | null; priceChangeAt: string | null;
  reducedEnabled: boolean; reducedInfo: string | null; entryNote: string | null;
};
const toZl = (g: number) => (g / 100).toFixed(2).replace(".", ",").replace(",00", "");
const TZ = "Europe/Warsaw";

/** ISO → wartość pola datetime-local w czasie polskim („2027-01-15T10:00”). */
function toLocal(iso: string | null): string {
  if (!iso) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
/** Wartość pola (czas polski) → ISO z właściwym przesunięciem (zima +01:00, lato +02:00). */
function fromLocal(v: string): string | null {
  if (!v) return null;
  const guess = new Date(`${v}:00Z`);
  const off = (d: Date) => { const l = toLocal(d.toISOString()); return (new Date(`${l}:00Z`).getTime() - d.getTime()) / 60000; };
  const t = new Date(guess.getTime() - off(guess) * 60000);
  return new Date(guess.getTime() - off(t) * 60000).toISOString();
}
const nice = (iso: string) => {
  const d = new Date(iso);
  return `${new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(d)}, godz. ${new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d)}`;
};

/** Sprzedaż: włącznik, okno dat (początek/koniec online), widoczność cen, cennik i zaplanowana zmiana cen. */
export default function EventSettings(p: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sales, setSales] = useState(p.salesOpen);
  const [prices, setPrices] = useState(p.showPrices);
  const [start, setStart] = useState(toLocal(p.startsAt));
  const [doors, setDoors] = useState(toLocal(p.doorsAt));
  const [from, setFrom] = useState(toLocal(p.salesFrom));
  const [end, setEnd] = useState(toLocal(p.salesEnd));
  const [change, setChange] = useState(toLocal(p.priceChangeAt));
  const [vals, setVals] = useState<Record<string, string>>(Object.fromEntries(p.categories.map((c) => [c.code, toZl(c.price_grosze)])));
  const [next, setNext] = useState<Record<string, string>>(Object.fromEntries(p.categories.map((c) => [c.code, c.next_price_grosze != null ? toZl(c.next_price_grosze) : ""])));
  const [redOn, setRedOn] = useState(p.reducedEnabled);
  const [coll, setColl] = useState(p.collectorEnabled);
  const [redVals, setRedVals] = useState<Record<string, string>>(Object.fromEntries(p.categories.map((c) => [c.code, c.reduced_price_grosze != null ? toZl(c.reduced_price_grosze) : ""])));
  const [redInfo, setRedInfo] = useState(p.reducedInfo ?? "");
  const [entry, setEntry] = useState(p.entryNote ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const num = (s: string) => Number(String(s ?? "").replace(/\s/g, "").replace(",", "."));

  async function save() {
    const parsed: Record<string, number> = {}, nextParsed: Record<string, number | null> = {};
    for (const c of p.categories) {
      const v = num(vals[c.code]);
      if (!Number.isFinite(v) || v < 0) { setMsg({ t: `Sprawdź cenę: ${c.name}.` }); return; }
      parsed[c.code] = Math.round(v * 100);
      const raw = (next[c.code] ?? "").trim();
      if (raw === "") nextParsed[c.code] = null;
      else { const n = num(raw); if (!Number.isFinite(n) || n < 0) { setMsg({ t: `Sprawdź nową cenę: ${c.name}.` }); return; } nextParsed[c.code] = Math.round(n * 100); }
    }
    const redParsed: Record<string, number | null> = {};
    for (const c of p.categories) {
      const raw = (redVals[c.code] ?? "").trim();
      if (raw === "") { redParsed[c.code] = null; continue; }
      const n = num(raw);
      if (!Number.isFinite(n) || n < 0) { setMsg({ t: `Sprawdź cenę ulgową: ${c.name}.` }); return; }
      redParsed[c.code] = Math.round(n * 100);
    }
    if (redOn && !Object.values(redParsed).some((v) => v != null)) { setMsg({ t: "Wpisz cenę ulgową co najmniej w jednej kategorii albo wyłącz bilety ulgowe." }); return; }
    const hasNext = Object.values(nextParsed).some((v) => v != null);
    if (change && !hasNext) { setMsg({ t: "Wpisz nowe ceny albo usuń datę zmiany ceny." }); return; }
    if (!change && hasNext) { setMsg({ t: "Podaj, od kiedy obowiązują nowe ceny." }); return; }
    if (!start) { setMsg({ t: "Podaj datę i godzinę koncertu." }); return; }
    if (doors && doors > start) { setMsg({ t: "Otwarcie drzwi musi być przed rozpoczęciem koncertu." }); return; }
    if (from && end && from >= end) { setMsg({ t: "Początek sprzedaży musi być wcześniej niż jej koniec." }); return; }
    if (sales && !prices) { setMsg({ t: "Nie można sprzedawać z ukrytymi cenami – włącz też „Pokaż ceny”." }); return; }
    setBusy(true); setMsg(null);
    const r = await api(`/api/admin/events/${p.eventId}/settings`, "POST", {
      starts_at: fromLocal(start), doors_at: fromLocal(doors),
      sales_open: sales, show_prices: prices, prices: parsed,
      sales_from: fromLocal(from), sales_end: fromLocal(end), price_change_at: fromLocal(change), next_prices: nextParsed,
      collector_enabled: coll, reduced_enabled: redOn, reduced_prices: redParsed, reduced_info: redInfo.trim() || null,
      entry_note: entry.trim() && entry.trim() !== DEFAULT_ENTRY_NOTE ? entry.trim() : null,
    });
    setBusy(false);
    setMsg(r.ok ? { t: "Zapisano. Strona sprzedaży odświeży się w ciągu minuty.", ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }

  const now = Date.now();
  const fromIso = fromLocal(from), endIso = fromLocal(end);
  const status = !sales ? "Sprzedaż wyłączona – na stronie „Sprzedaż wkrótce”."
    : fromIso && now < new Date(fromIso).getTime() ? `Sprzedaż ruszy automatycznie ${nice(fromIso)}. Do tego czasu na stronie „Sprzedaż od …”.`
    : endIso && now >= new Date(endIso).getTime() ? "Sprzedaż online zakończona (minął koniec sprzedaży)."
    : `Sprzedaż trwa${endIso ? ` do ${nice(endIso)}` : " do rozpoczęcia koncertu"}.`;

  if (!open) return (
    <button type="button" className="btn block" onClick={() => setOpen(true)}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
      Termin, sprzedaż i ceny
    </button>
  );
  return (
    <div className="toolbar ev-set" style={{ flexDirection: "column", alignItems: "stretch" }}>
      <b>Termin, sprzedaż i ceny – {p.city}</b>
      <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={sales} onChange={(e) => { setSales(e.target.checked); if (e.target.checked) setPrices(true); }} />Sprzedaż włączona (w ramach dat poniżej)</label>
      <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={prices} disabled={sales} onChange={(e) => setPrices(e.target.checked)} />Pokaż ceny na stronie i w danych dla Google</label>

      <fieldset className="ev-dates">
        <legend>Termin koncertu <span className="note">(czas polski)</span></legend>
        <label>Data i godzina rozpoczęcia
          <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          <span className="note">Zmienia datę na stronie, w Google, na nowych biletach i w mailach.</span>
        </label>
        <label>Otwarcie drzwi
          <input type="datetime-local" value={doors} max={start} onChange={(e) => setDoors(e.target.value)} />
          <span className="note">Puste = bez godziny otwarcia drzwi.</span>
        </label>
        {start && toLocal(p.startsAt) !== start && <p className="note" style={{ gridColumn: "1 / -1", margin: 0 }}>⚠ Nowy termin: {nice(fromLocal(start)!)}. Kupujący, którzy mają już bilety, nie dostaną automatycznie powiadomienia – wyślij im informację osobno (lista w „Zamówieniach online”).</p>}
      </fieldset>
      <fieldset className="ev-dates">
        <legend>Okres sprzedaży online <span className="note">(czas polski)</span></legend>
        <label>Początek sprzedaży
          <input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="note">Puste = od razu po włączeniu sprzedaży.</span>
        </label>
        <label>Koniec sprzedaży
          <input type="datetime-local" value={end} max={start || toLocal(p.startsAt)} onChange={(e) => setEnd(e.target.value)} />
          <span className="note">Puste = do rozpoczęcia koncertu ({start ? nice(fromLocal(start)!) : nice(p.startsAt)}).</span>
        </label>
      </fieldset>
      <p className="note" style={{ margin: 0 }}><b>{status}</b></p>

      <table className="tbl" style={{ fontSize: 13.5 }}>
        <thead><tr><th>Kategoria</th><th className="r">Cena teraz (zł)</th><th className="r">Nowa cena (zł)</th>{redOn && <th className="r">Ulgowy (zł)</th>}</tr></thead>
        <tbody>{p.categories.map((c) => (
          <tr key={c.code}>
            <td>{c.name}</td>
            <td className="r"><input aria-label={`Cena: ${c.name}`} inputMode="decimal" value={vals[c.code]} onChange={(e) => setVals((v) => ({ ...v, [c.code]: e.target.value }))} style={{ width: 100, textAlign: "right", minHeight: 36 }} /></td>
            <td className="r"><input aria-label={`Nowa cena: ${c.name}`} inputMode="decimal" placeholder="—" value={next[c.code]} onChange={(e) => setNext((v) => ({ ...v, [c.code]: e.target.value }))} style={{ width: 100, textAlign: "right", minHeight: 36 }} /></td>
            {redOn && <td className="r"><input aria-label={`Cena ulgowa: ${c.name}`} inputMode="decimal" placeholder="brak" value={redVals[c.code]} onChange={(e) => setRedVals((v) => ({ ...v, [c.code]: e.target.value }))} style={{ width: 100, textAlign: "right", minHeight: 36 }} /></td>}
          </tr>
        ))}</tbody>
      </table>
      <fieldset className="ev-dates one">
        <legend>Bilety ulgowe</legend>
        <label className="check" style={{ margin: 0, flexDirection: "row", fontWeight: 600 }}><input type="checkbox" checked={redOn} onChange={(e) => setRedOn(e.target.checked)} />Sprzedawaj bilety ulgowe online</label>
        {redOn && <label>Kto ma prawo do ulgi
          <input type="text" maxLength={200} value={redInfo} placeholder="np. uczniowie, studenci do 26 lat, seniorzy 65+" onChange={(e) => setRedInfo(e.target.value)} />
          <span className="note">Klient widzi to przy wyborze biletu, a na bilecie ulgowym jest prośba o okazanie dokumentu. Ceny ulgowe wpisz w kolumnie „Ulgowy” – kategoria bez ceny nie ma ulgi.</span>
        </label>}
      </fieldset>
      <fieldset className="ev-dates one">
        <legend>Bilety kolekcjonerskie</legend>
        <label className="check" style={{ margin: 0, flexDirection: "row", fontWeight: 600 }}><input type="checkbox" checked={coll} onChange={(e) => setColl(e.target.checked)} />Sprzedawaj bilety kolekcjonerskie z wysyłką (Paczkomat / kurier)</label>
        <span className="note">Klient wybiera miejsce jak zwykle, a zamiast e-biletu dostaje drukowany bilet (format DL) pocztą. Koszt dostawy doliczany do zamówienia – ustawisz go w „Sklep i wysyłki”. Zamówienia do nadania są w „Wysyłki”.</span>
      </fieldset>
      <fieldset className="ev-dates">
        <legend>Zmiana ceny <span className="note">(np. koniec przedsprzedaży)</span></legend>
        <label>Nowa cena obowiązuje od
          <input type="datetime-local" value={change} onChange={(e) => setChange(e.target.value)} />
          <span className="note">Od tej chwili „Nowa cena” zastąpi „Cenę teraz”. Puste pole daty i nowych cen = bez zmiany.</span>
        </label>
        {change && <button type="button" className="btn sm ghost" onClick={() => { setChange(""); setNext(Object.fromEntries(p.categories.map((c) => [c.code, ""]))); }}>Usuń zaplanowaną zmianę</button>}
      </fieldset>
      <fieldset className="ev-dates one">
        <legend>Przed wejściem <span className="note">(tekst na bilecie PDF)</span></legend>
        <label>Tekst na bilecie
          <textarea rows={3} maxLength={600} value={entry || DEFAULT_ENTRY_NOTE} onChange={(e) => setEntry(e.target.value)} />
          <span className="note">Np. inna godzina otwarcia drzwi, szatnia, zakaz wnoszenia napojów. {entry && entry !== DEFAULT_ENTRY_NOTE ? "Ustawiony własny tekst." : "Teraz: tekst domyślny."}</span>
        </label>
        {entry && entry !== DEFAULT_ENTRY_NOTE && <button type="button" className="btn sm ghost" onClick={() => setEntry("")}>Przywróć tekst domyślny</button>}
      </fieldset>
      <p className="note" style={{ margin: 0 }}>Ceny obowiązują dla nowych zamówień. Opłacone bilety i rezerwacje grupowe zachowują swoje ceny. Ceny w grupach wstępnych liczą się przy potwierdzeniu. Klienci widzą na stronie datę zmiany ceny i nową cenę.</p>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status" style={{ margin: 0 }}>{msg.t}</div>}
      <div className="row"><button className="btn sm" disabled={busy} onClick={save}>Zapisz</button><button className="btn sm ghost" onClick={() => setOpen(false)}>Zamknij</button></div>
    </div>
  );
}
