"use client";
import { useState } from "react";
import type { FdConcert } from "@/lib/fandango-view";
import ConcertDialog from "./ConcertDialog";

/** Wersja B: bilety zawieszone na drążku – kołyszą się pod kursorem, po kliknięciu karta koncertu. */
export default function TicketRail({ concerts }: { concerts: FdConcert[] }) {
  const [open, setOpen] = useState<FdConcert | null>(null);
  const [hot, setHot] = useState(0);
  if (!concerts.length) return null;
  const c = concerts[hot];
  return (
    <section className="fd-railhero" aria-label="Najbliższe koncerty">
      <div className="fd-railhero-head">
        <p className="fd-kicker">Fandango Polska · koncerty {new Date(concerts[0].date).getFullYear()}</p>
        <h1 className="fd-rail-h">Wybierz swój <em>wieczór</em></h1>
        <p className="fd-rail-sub">Najedź na bilet albo go kliknij – zobaczysz szczegóły i przejdziesz prosto do zakupu.</p>
      </div>
      <div className="fd-rail" role="list">
        <div className="fd-bar" aria-hidden="true" />
        {concerts.map((x, j) => (
          <div role="listitem" key={x.slug} className="fd-hang" style={{ ["--d" as string]: `${j * 0.35}s` }}>
            <button type="button" className={`fd-tag${j === hot ? " on" : ""}`} onMouseEnter={() => setHot(j)} onFocus={() => setHot(j)} onClick={() => setOpen(x)}
              aria-label={`${x.artist} – ${x.title}, ${x.dateLong}, ${x.city}. Szczegóły i bilety`}>
              <span className="fd-hook" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.image} alt="" />
              <span className="fd-tag-date"><b>{x.day}</b> {x.month}</span>
              <span className="fd-tag-name">{x.artist}</span>
              <span className="fd-tag-city">{x.city}</span>
            </button>
          </div>
        ))}
      </div>
      <div className="fd-rail-info" key={c.slug} aria-live="polite">
        <div>
          <b>{c.artist} · {c.title}</b>
          <span>{c.weekday}, {c.dateLong}, godz. {c.time} · {c.venue}, {c.city}</span>
        </div>
        <div className="fd-row">
          {c.price && <span className="fd-price">{c.price}</span>}
          <a className="fd-btn" href={c.url}>Kup bilet <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <ConcertDialog c={open} onClose={() => setOpen(null)} />
    </section>
  );
}
