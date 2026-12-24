"use client";
import { useEffect, useRef, useState } from "react";
import type { Locker } from "@/lib/locker-search";

const CODE = "[A-Za-z]{3}[0-9]{1,3}[A-Za-z]{0,3}";

/** Wybór Paczkomatu po nazwie ulicy. Kod wybranego punktu trafia do pola ship_locker. */
export default function LockerPicker() {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Locker | null>(null);
  const [res, setRes] = useState<{ q: string; total: number; items: Locker[] } | null>(null);
  const [down, setDown] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { fetch("/api/shipping/lockers").catch(() => {}); }, []);
  useEffect(() => {
    input.current?.setCustomValidity(sel ? "" : "Wybierz Paczkomat z listy pod polem.");
  }, [sel, down]);
  useEffect(() => {
    if (sel || q.trim().length < 3) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/shipping/lockers?q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal });
        if (!r.ok) { setDown(true); return; }
        const j: { total: number; items: Locker[] } = await r.json();
        setRes({ q, ...j });
        if (j.total === 1) setSel(j.items[0]);
      } catch { if (!ctl.signal.aborted) setDown(true); }
    }, 300);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, sel]);

  // lista niedostępna – można wpisać kod ręcznie, żeby nie blokować zakupu
  if (down) return (
    <>
      <label htmlFor="ship_locker">Kod Paczkomatu</label>
      <input id="ship_locker" name="ship_locker" type="text" required pattern={CODE} placeholder="np. WRO01M" autoCapitalize="characters" maxLength={12} />
      <p className="note" style={{ margin: "2px 0 0" }}>Wyszukiwarka chwilowo nie działa. Kod znajdziesz na <a href="https://inpost.pl/znajdz-paczkomat" target="_blank" rel="noreferrer">mapie Paczkomatów InPost</a>.</p>
    </>
  );

  const show = !sel && res && q.trim().length >= 3;
  return (
    <div className="locker">
      <input type="hidden" name="ship_locker" value={sel?.code ?? ""} />
      <label htmlFor="locker_q">Paczkomat – wpisz ulicę</label>
      <input id="locker_q" ref={input} type="text" value={q} autoComplete="off" placeholder="np. Świdnicka Wrocław" onChange={(e) => { setSel(null); setQ(e.target.value); }} />
      {sel ? (
        <div className="locker-sel" role="status">
          <div><b>{sel.code}</b> · {sel.street}, {sel.postcode} {sel.city}{sel.hint && <small>{sel.hint}</small>}</div>
          <button type="button" className="btn ghost" onClick={() => { setSel(null); setQ(""); setRes(null); input.current?.focus(); }}>Zmień</button>
        </div>
      ) : show ? (
        <>
          {res.items.length > 0 && <ul className="locker-list">{res.items.map((l) => (
            <li key={l.code}><button type="button" onClick={() => { setSel(l); setQ(`${l.street}, ${l.city}`); }}><b>{l.street || l.code}, {l.city}</b><small>{l.code}{l.hint ? ` · ${l.hint}` : ""}</small></button></li>
          ))}</ul>}
          <p className="note" role="status" style={{ margin: "2px 0 0" }}>{res.total === 0 ? "Brak Paczkomatu przy takim adresie. Sprawdź pisownię albo wpisz sąsiednią ulicę." : res.total > res.items.length ? `Pasuje ${res.total} punktów – dopisz miejscowość.` : "Wybierz Paczkomat z listy."}</p>
        </>
      ) : <p className="note" style={{ margin: "2px 0 0" }}>Wpisz ulicę, najlepiej z miejscowością. Powiadomienie o paczce przyjdzie SMS-em na podany telefon.</p>}
    </div>
  );
}
