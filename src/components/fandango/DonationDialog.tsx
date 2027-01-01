"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { DONATION_MAX, DONATION_MIN, DONATION_PRESETS, donationGrosze } from "@/lib/donation";

const pln = (grosze: number) => `${(grosze / 100).toLocaleString("pl-PL", { minimumFractionDigits: grosze % 100 ? 2 : 0 })} zł`;

/** Po pokazaniu okna (ręcznie albo automatycznie) nie wyskakuje ono drugi raz w tej samej wizycie. */
const SHOWN = "fd-don-shown";
const ENTRY = "fd-don-entry";
export const DONATION_POPUP_MS = 30_000;

/** Okno darowizny (w stylu karty koncertu): wybór kwoty i przejście do bramki płatności. */
export function DonationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [preset, setPreset] = useState<number | null>(30);
  const [own, setOwn] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const grosze = preset === null ? donationGrosze(own) : preset * 100;

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) {
      d.showModal();
      try { sessionStorage.setItem(SHOWN, "1"); } catch { /* tryb prywatny */ }
    }
    if (!open && d.open) d.close();
  }, [open]);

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
      <dialog ref={ref} className="fd-dialog" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby={titleId}>
        <div className="fd-dlg-in fd-don">
          <button type="button" className="fd-x" onClick={() => ref.current?.close()} aria-label="Zamknij">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="fd-dlg-img" src="/img/festiwal/2025-los-duendes-manton.jpg" alt="Tancerka flamenco z chustą manton na scenie" loading="lazy" />
          <form className="fd-dlg-body" onSubmit={pay} noValidate>
            <p className="fd-kicker">Wesprzyj Fandango</p>
            <h2 id={titleId} className="fd-don-h">Darowizna<em>na cele statutowe</em></h2>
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
            <div className="fd-don-cta">
            <button type="submit" className="fd-btn" disabled={busy}>{busy ? "Otwieramy płatność…" : grosze === null ? "Przekaż darowiznę" : `Przekaż ${pln(grosze)}`}</button>
            {error && <p className="fd-don-err" role="alert">{error}</p>}
            <p className="fd-muted small">Płatność obsługuje Mollie. <Link href="/polityka-prywatnosci#darowizny">Polityka prywatności</Link></p>
            </div>
          </form>
        </div>
      </dialog>
  );
}

/** Przycisk otwierający okno darowizny. */
export default function DonationDialog({ label = "Przekaż darowiznę", className = "fd-btn" }: { label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      <DonationModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Okno otwierane samo po 30 s od wejścia na stronę – raz na wizytę. */
export function DonationPopup() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let entry = Date.now();
    try {
      if (sessionStorage.getItem(SHOWN)) return;
      // czas liczony od pierwszego wejścia, nie od każdej podstrony
      entry = Number(sessionStorage.getItem(ENTRY)) || entry;
      sessionStorage.setItem(ENTRY, String(entry));
    } catch { /* tryb prywatny: liczymy od tej podstrony */ }
    const show = () => {
      try { if (sessionStorage.getItem(SHOWN)) return; } catch { /* jw. */ }
      // nie przerywamy: inne okno, galeria, menu, wpisywanie w formularzu, karta w tle
      const busy = document.hidden || document.querySelector("dialog[open], .fd-mnav.open") || document.activeElement?.matches("input, textarea, select, iframe");
      if (busy) timer = setTimeout(show, 5000);
      else setOpen(true);
    };
    timer = setTimeout(show, Math.max(0, entry + DONATION_POPUP_MS - Date.now()));
    return () => clearTimeout(timer);
  }, []);
  return <DonationModal open={open} onClose={() => setOpen(false)} />;
}
