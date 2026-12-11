"use client";
import { useEffect, useRef, useState } from "react";
import { cdnImg } from "@/lib/imageLoader";

export type Shot = { src: string | null; alt: string; label: string; credit?: string; wide?: boolean; tall?: boolean };

/** Miniatury z wariantów webp (scripts/img-variants.sh); w podglądzie wersja 1920 px. */
const thumb = (s: Shot) => cdnImg(s.src!).replace(/\.jpg$/, s.wide ? ".w1200.webp" : ".w828.webp");

/** Galeria z podglądem na pełnym ekranie (strzałki, Esc). Puste ramki czekają na zdjęcia z festiwalu. */
export default function Gallery({ shots }: { shots: Shot[] }) {
  const real = shots.map((s, i) => ({ ...s, i })).filter((s) => s.src);
  const [at, setAt] = useState<number | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (!d) return; if (at != null && !d.open) d.showModal(); if (at == null && d.open) d.close(); }, [at]);
  const pos = at == null ? -1 : real.findIndex((r) => r.i === at);
  const go = (k: number) => setAt(real[(pos + k + real.length) % real.length].i);
  const cur = at == null ? null : shots[at];
  return (
    <>
      <div className="fd-gal">
        {shots.map((s, i) => s.src ? (
          <button key={i} type="button" className={`fd-shot${s.wide ? " wide" : ""}${s.tall ? " tall" : ""}`} data-reveal onClick={() => setAt(i)} aria-label={`Powiększ: ${s.alt}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(s)} alt={s.alt} loading="lazy" decoding="async" />
            <span className="fd-shot-cap">{s.label}</span>
          </button>
        ) : (
          <div key={i} className={`fd-shot slot${s.wide ? " wide" : ""}${s.tall ? " tall" : ""}`} data-reveal>
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="9" cy="10" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M4 18l5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
      <dialog ref={dlg} className="fd-lightbox" onClose={() => setAt(null)} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }} aria-label="Galeria">
        {cur?.src && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cdnImg(cur.src).replace(/\.jpg$/, ".w1920.webp")} alt={cur.alt} />
            <figcaption>{cur.label}{cur.credit ? ` · ${cur.credit}` : ""} <span>{pos + 1} / {real.length}</span></figcaption>
          </figure>
        )}
        <button type="button" className="fd-x" onClick={() => setAt(null)} aria-label="Zamknij"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
        {real.length > 1 && <>
          <button type="button" className="fd-arrow lb-l" onClick={() => go(-1)} aria-label="Poprzednie zdjęcie"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
          <button type="button" className="fd-arrow lb-r" onClick={() => go(1)} aria-label="Następne zdjęcie"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
        </>}
      </dialog>
    </>
  );
}
