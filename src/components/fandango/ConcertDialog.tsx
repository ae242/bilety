"use client";
import { useEffect, useRef } from "react";
import type { FdConcert } from "@/lib/fandango-view";

/** Karta koncertu (modal): zdjęcie, opis i przejście do zakupu w bileterii. */
export default function ConcertDialog({ c, onClose }: { c: FdConcert | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (c && !d.open) d.showModal();
    if (!c && d.open) d.close();
  }, [c]);
  return (
    <dialog ref={ref} className="fd-dialog" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-labelledby="fd-dlg-h">
      {c && (
        <div className="fd-dlg-in">
          <button type="button" className="fd-x" onClick={onClose} aria-label="Zamknij">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="fd-dlg-img" src={c.image} alt={c.imageAlt} />
          <div className="fd-dlg-body">
            <p className="fd-kicker">{c.kicker}</p>
            <h2 id="fd-dlg-h">{c.artist}<em>{c.title}</em></h2>
            <dl className="fd-facts">
              <div><dt>Kiedy</dt><dd>{c.weekday}, {c.dateLong}, godz. {c.time}</dd></div>
              <div><dt>Gdzie</dt><dd>{c.venue}, {c.city}</dd></div>
              {c.price && <div><dt>Bilety</dt><dd>{c.price}</dd></div>}
            </dl>
            <p className="fd-lead">{c.lead}</p>
            <div className="fd-row">
              <a className="fd-btn" href={c.url}>Kup bilet</a>
              <span className="fd-status">{c.status}</span>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
