"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FdConcert } from "@/lib/fandango-view";
import ConcertDialog from "./ConcertDialog";

const pad = (n: number) => String(n).padStart(2, "0");

/** Wersja A: duży, obracający się kadr koncertu, strzałki 01/0N, karta ze szczegółami i „Kup bilet”. */
export default function HeroCarousel({ concerts }: { concerts: FdConcert[] }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [open, setOpen] = useState<FdConcert | null>(null);
  const touch = useRef<number | null>(null);
  const n = concerts.length;
  const go = useCallback((d: 1 | -1) => { setDir(d); setI((x) => (x + d + n) % n); }, [n]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (open || !(e.target instanceof HTMLElement) || !e.target.closest(".fd-hero")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go, open]);

  if (!n) return null;
  const c = concerts[i];
  const next = concerts[(i + 1) % n];
  const prev = concerts[(i - 1 + n) % n];

  return (
    <section className="fd-hero" aria-roledescription="karuzela" aria-label="Najbliższe koncerty"
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); touch.current = null; }}>
      <div className="fd-hero-bg" key={`bg-${c.slug}`} style={{ backgroundImage: `url(${c.image})` }} aria-hidden="true" />
      <div className="fd-hero-in">
        <div className="fd-hero-txt" key={`t-${c.slug}`} aria-live="polite">
          <p className="fd-kicker"><span className="fd-dot" />Koncert · {c.city}</p>
          <h1 className="fd-hero-h">{c.artist}<em>{c.title}</em></h1>
          <p className="fd-hero-meta">{c.weekday}, {c.dateLong} · godz. {c.time}<br />{c.venue}</p>
          <div className="fd-chips"><span>{c.kicker}</span>{c.price && <span className="gold">{c.price}</span>}{!c.onSale && <span className="gold">{c.status}</span>}</div>
          <div className="fd-row">
            <a className="fd-btn" href={c.url}>{c.cta} <span aria-hidden="true">→</span></a>
            <button type="button" className="fd-btn ghost" onClick={() => setOpen(c)}>Szczegóły</button>
          </div>
        </div>

        <div className="fd-stage">
          <svg className="fd-ring" viewBox="0 0 400 400" aria-hidden="true">
            <defs><path id="fd-circ" d="M200,200 m-180,0 a180,180 0 1,1 360,0 a180,180 0 1,1 -360,0" /></defs>
            <text><textPath href="#fd-circ" textLength="1120" lengthAdjust="spacing">FANDANGO POLSKA · FLAMENCO · GITARA · KONCERTY · FANDANGO POLSKA · FLAMENCO · KONCERTY ·</textPath></text>
          </svg>
          <button type="button" className={`fd-disc spin-${dir > 0 ? "r" : "l"}`} key={`d-${c.slug}`} onClick={() => setOpen(c)} aria-label={`Szczegóły: ${c.artist} – ${c.title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.image} alt="" />
          </button>
          <div className="fd-ticket" key={`k-${c.slug}`}>
            <b>{c.day}</b><span>{c.month}</span>
          </div>
          {n > 1 && (
            <button type="button" className="fd-peek" onClick={() => go(1)} aria-label={`Następny koncert: ${next.artist}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={next.image} alt="" />
            </button>
          )}
        </div>
      </div>

      {n > 1 && (
        <div className="fd-hero-nav">
          <button type="button" className="fd-arrow" onClick={() => go(-1)} aria-label={`Poprzedni koncert: ${prev.artist}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <span className="fd-count"><b>{pad(i + 1)}</b> / {pad(n)}</span>
          <button type="button" className="fd-arrow" onClick={() => go(1)} aria-label={`Następny koncert: ${next.artist}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <ol className="fd-dots" aria-label="Wybierz koncert">
            {concerts.map((x, j) => (
              <li key={x.slug}><button type="button" aria-current={j === i} aria-label={`${x.artist}, ${x.dateLong}`} onClick={() => { setDir(j > i ? 1 : -1); setI(j); }} /></li>
            ))}
          </ol>
        </div>
      )}
      <ConcertDialog c={open} onClose={() => setOpen(null)} />
    </section>
  );
}
