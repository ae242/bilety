"use client";
import { useEffect, useRef, useState } from "react";
import { ARTISTS, FESTIVAL, PLACES } from "@/lib/fandango";

const KIND = { koncert: "Koncert", warsztaty: "Warsztaty", targi: "Targi" } as const;

/** Interaktywny program festiwalu: dni jako zakładki, oś godzin, profile artystów i miejsca. */
export default function FestivalProgram() {
  const [day, setDay] = useState(0);
  const [artist, setArtist] = useState<string | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (!d) return; if (artist && !d.open) d.showModal(); if (!artist && d.open) d.close(); }, [artist]);
  const d = FESTIVAL.days[day];
  const a = artist ? ARTISTS[artist] : null;
  const usedPlaces = [...new Set(FESTIVAL.days.flatMap((x) => x.items.map((i) => i.place)))];

  return (
    <div className="fd-prog">
      <div className="fd-tabs" role="tablist" aria-label="Dni festiwalu">
        {FESTIVAL.days.map((x, j) => (
          <button key={x.date} type="button" role="tab" id={`fd-day-${j}`} aria-selected={j === day} aria-controls="fd-day-panel" onClick={() => setDay(j)}>
            <b>{x.label.split(" ")[1]}</b><span>{x.label.split(" ")[0]}</span><small>{x.items.length} {x.items.length === 1 ? "wydarzenie" : "wydarzenia"}</small>
          </button>
        ))}
      </div>
      <div className="fd-prog-grid">
        <ol className="fd-line" id="fd-day-panel" role="tabpanel" aria-labelledby={`fd-day-${day}`} key={d.date}>
          {d.items.map((it, j) => (
            <li key={it.time} className={`fd-slot k-${it.kind}${place && place !== it.place ? " dim" : ""}`} style={{ ["--i" as string]: j }}>
              <time>{it.time}{it.end && <small>–{it.end}</small>}</time>
              <div className="fd-slot-card">
                <span className="fd-ev-kind">{KIND[it.kind]}</span>
                <h4>{it.title}</h4>
                <p className="fd-slot-sub">{it.subtitle}</p>
                <p>{it.text}</p>
                <div className="fd-slot-foot">
                  <button type="button" className="fd-link" onClick={() => setPlace(place === it.place ? null : it.place)}>
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="9.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
                    {PLACES[it.place].name}
                  </button>
                  {it.price && <span className="fd-price">{it.price}</span>}
                </div>
                <div className="fd-people">
                  {it.artists.map((k) => (
                    <button key={k} type="button" className="fd-person" onClick={() => setArtist(k)}>
                      <span className="fd-ava" aria-hidden="true">{ARTISTS[k].name.split(" ").filter((w) => /^\p{Lu}/u.test(w)).map((w) => w[0]).slice(0, 2).join("")}</span>
                      <span><b>{ARTISTS[k].name}</b><small>{ARTISTS[k].role}</small></span>
                    </button>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <aside className="fd-places" aria-label="Miejsca festiwalu">
          <h4>Miejsca</h4>
          <p className="fd-muted">Kliknij miejsce, żeby podświetlić jego wydarzenia.</p>
          <ul>
            {usedPlaces.map((k) => (
              <li key={k}>
                <button type="button" aria-pressed={place === k} onClick={() => setPlace(place === k ? null : k)}>
                  <b>{PLACES[k].name}</b><span>{PLACES[k].address}</span>
                </button>
                <a href={PLACES[k].maps} target="_blank" rel="noreferrer" className="fd-link">Mapa ↗</a>
              </li>
            ))}
          </ul>
          <p className="fd-muted small">{FESTIVAL.fair}</p>
        </aside>
      </div>
      <dialog ref={dlg} className="fd-dialog fd-artist" onClose={() => setArtist(null)} onClick={(e) => { if (e.target === dlg.current) setArtist(null); }} aria-labelledby="fd-art-h">
        {a && (
          <div className="fd-dlg-body">
            <button type="button" className="fd-x" onClick={() => setArtist(null)} aria-label="Zamknij">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <p className="fd-kicker">{a.role}</p>
            <h2 id="fd-art-h">{a.name}</h2>
            <p className="fd-lead">{a.bio}</p>
          </div>
        )}
      </dialog>
    </div>
  );
}
