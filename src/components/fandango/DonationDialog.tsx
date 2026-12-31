"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DONATION_MAX, DONATION_MIN, DONATION_PRESETS, donationGrosze } from "@/lib/donation";

const pln = (grosze: number) => `${(grosze / 100).toLocaleString("pl-PL", { minimumFractionDigits: grosze % 100 ? 2 : 0 })} zł`;

/** Przycisk i okno darowizny (w stylu karty koncertu): wybór kwoty i przejście do bramki płatności. */
export default function DonationDialog({ label = "Przekaż darowiznę", className = "fd-btn" }: { label?: string; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [preset, setPreset] = useState<number | null>(30);
  const [own, setOwn] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const grosze = preset === null ? donationGrosze(own) : preset * 100;

  // powrót przyciskiem „wstecz” z bramki przywraca stronę z pamięci – odblokuj przycisk
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (grosze === null) { setError(`Wpisz kwotę od ${DONATION_MIN} do ${DONATION_MAX.toLocaleString("pl-PL")} zł.`); return; }
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/donate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ grosze }) });
      const j = (await r.json()) as { url?: string };
      if (!r.ok || !j.url) throw new Error();
      window.location.assign(j.url);
    } catch {
      setBusy(false);
      setError("Nie udało się otworzyć płatności. Spróbuj ponownie za chwilę albo wpłać przelewem.");
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>{label}</button>
      <dialog ref={ref} className="fd-dialog" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="fd-don-h">
        <div className="fd-dlg-in">
          <button type="button" className="fd-x" onClick={() => ref.current?.close()} aria-label="Zamknij">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="fd-dlg-img" src="/img/festiwal/2025-los-duendes-manton.jpg" alt="Tancerka flamenco z chustą manton na scenie" loading="lazy" />
          <form className="fd-dlg-body" onSubmit={pay} noValidate>
            <p className="fd-kicker">Wesprzyj Fandango</p>
            <h2 id="fd-don-h">Darowizna<em>na cele statutowe</em></h2>
            <p>Każda wpłata pomaga nam organizować koncerty, festiwal i warsztaty.</p>
            <fieldset className="fd-amounts">
              <legend>Wybierz kwotę</legend>
              {DONATION_PRESETS.map((v) => (
                <button key={v} type="button" aria-pressed={preset === v} onClick={() => { setPreset(v); setOwn(""); setError(""); }}>{v} zł</button>
              ))}
            </fieldset>
            <label className="fd-own">
              <span>lub wpisz dowolną kwotę (zł)</span>
              <input type="text" inputMode="decimal" value={own} placeholder="np. 75" maxLength={9} autoComplete="off"
                onFocus={() => setPreset(null)} onChange={(e) => { setOwn(e.target.value); setPreset(null); setError(""); }} />
            </label>
            <button type="submit" className="fd-btn" disabled={busy}>{busy ? "Otwieramy płatność…" : grosze === null ? "Przekaż darowiznę" : `Przekaż ${pln(grosze)}`}</button>
            {error && <p className="fd-don-err" role="alert">{error}</p>}
            <p className="fd-muted small">Płatność obsługuje Mollie. <Link href="/polityka-prywatnosci#darowizny">Polityka prywatności</Link></p>
          </form>
        </div>
      </dialog>
    </>
  );
}
