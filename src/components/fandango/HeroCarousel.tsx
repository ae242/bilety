"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FdConcert } from "@/lib/fandango-view";
import ConcertDialog from "./ConcertDialog";
import { DonationModal } from "./DonationDialog";
import Link from "next/link";

/** Slajd z zestawem dwóch płyt – pokazywany po koncertach. Kwoty przychodzą gotowe z serwera. */
export type HeroOffer = { price: string; full: string; priceShort: string; titles: string[]; covers: string[]; url: string };

const DONATE_IMG = "/img/festiwal/2025-los-duendes-manton.jpg";

const pad = (n: number) => String(n).padStart(2, "0");

/** Wersja A: duży, obracający się kadr koncertu, strzałki 01/0N, karta ze szczegółami i „Kup bilet”. */
export default function HeroCarousel({ concerts, offer }: { concerts: FdConcert[]; offer?: HeroOffer | null }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [open, setOpen] = useState<FdConcert | null>(null);
  const [donate, setDonate] = useState(false);
  const touch = useRef<number | null>(null);
  const slides = [
    ...concerts.map((c) => ({ key: c.slug, c, image: c.image, name: c.artist, label: `${c.artist}, ${c.dateLong}` })),
    ...(offer ? [{ key: "plyty", c: null, image: offer.covers[0], name: "zestaw dwóch płyt", label: "Zestaw dwóch płyt" }] : []),
    { key: "darowizna", c: null, image: DONATE_IMG, name: "wesprzyj nas", label: "Wesprzyj nas – darowizna" },
  ];
  const n = slides.length;
  const go = useCallback((d: 1 | -1) => { setDir(d); setI((x) => (x + d + n) % n); }, [n]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (open || donate || !(e.target instanceof HTMLElement) || !e.target.closest(".fd-hero")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go, open, donate]);

  if (!n) return null;
  const slide = slides[i % n];
  const c = slide.c;
  const isDonate = slide.key === "darowizna";
  const next = slides[(i + 1) % n];
  const prev = slides[(i - 1 + n) % n];

  return (
    <>
    <section className="fd-hero" aria-roledescription="karuzela" aria-label="Najbliższe koncerty, płyty i wsparcie"
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); touch.current = null; }}>
      <div className="fd-hero-bg" key={`bg-${slide.key}`} style={{ backgroundImage: `url(${slide.image})` }} aria-hidden="true" />
      <div className="fd-hero-in">
        <div className="fd-hero-txt" key={`t-${slide.key}`} aria-live="polite">
          {c ? (
            <>
              <p className="fd-kicker"><span className="fd-dot" />Koncert · {c.city}</p>
              <h1 className="fd-hero-h">{c.artist}<em>{c.title}</em></h1>
              <p className="fd-hero-meta">{c.weekday}, {c.dateLong} · godz. {c.time}<br />{c.venue}</p>
              <div className="fd-chips"><span>{c.kicker}</span>{c.price && <span className="gold">{c.price}</span>}{!c.onSale && <span className="gold">{c.status}</span>}</div>
              <div className="fd-row">
                <a className="fd-btn" href={c.url}>{c.cta} <span aria-hidden="true">→</span></a>
                <button type="button" className="fd-btn ghost" onClick={() => setOpen(c)}>Szczegóły</button>
              </div>
            </>
          ) : isDonate ? (
            <>
              <p className="fd-kicker"><span className="fd-dot" />Wesprzyj Fandango</p>
              <h2 className="fd-hero-h">Wesprzyj<em>flamenco</em></h2>
              <p className="fd-hero-meta">Twoja darowizna pomaga nam organizować<br />koncerty, festiwal i warsztaty.</p>
              <div className="fd-chips"><span>Darowizna od 5 zł</span><span className="gold">1,5% podatku</span></div>
              <div className="fd-row">
                <button type="button" className="fd-btn" onClick={() => setDonate(true)}>Przekaż darowiznę <span aria-hidden="true">→</span></button>
                <Link className="fd-btn ghost" href="/wesprzyj">Inne sposoby</Link>
              </div>
            </>
          ) : offer && (
            <>
              <p className="fd-kicker"><span className="fd-dot" />Płyty CD · oferta</p>
              <h2 className="fd-hero-h">Dwie płyty<em>za {offer.price}</em></h2>
              <p className="fd-hero-meta">{offer.titles.join(" + ")}<br />Zamiast {offer.full} osobno, dostawę płacisz raz.</p>
              <div className="fd-chips"><span>Zestaw 2 CD · flamenco</span><span className="gold">Paczkomat lub kurier</span></div>
              <div className="fd-row">
                <a className="fd-btn" href={offer.url}>Kup zestaw <span aria-hidden="true">→</span></a>
                <a className="fd-btn ghost" href={offer.url}>Posłuchaj fragmentów</a>
              </div>
            </>
          )}
        </div>

        <div className="fd-stage">
          <svg className="fd-ring" viewBox="0 0 400 400" aria-hidden="true">
            <defs><path id="fd-circ" d="M200,200 m-180,0 a180,180 0 1,1 360,0 a180,180 0 1,1 -360,0" /></defs>
            <text><textPath href="#fd-circ" textLength="1120" lengthAdjust="spacing">FANDANGO POLSKA · FLAMENCO · GITARA · KONCERTY · FANDANGO POLSKA · FLAMENCO · KONCERTY ·</textPath></text>
          </svg>
          {c ? (
            <button type="button" className={`fd-disc spin-${dir > 0 ? "r" : "l"}`} key={`d-${slide.key}`} onClick={() => setOpen(c)} aria-label={`Szczegóły: ${c.artist} – ${c.title}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt="" />
            </button>
          ) : isDonate ? (
            <button type="button" className={`fd-disc spin-${dir > 0 ? "r" : "l"}`} key={`d-${slide.key}`} onClick={() => setDonate(true)} aria-label="Przekaż darowiznę">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={DONATE_IMG} alt="" />
            </button>
          ) : offer && (
            <a className={`fd-disc fd-disc-cd spin-${dir > 0 ? "r" : "l"}`} key={`d-${slide.key}`} href={offer.url} aria-label="Zestaw dwóch płyt – zobacz">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {offer.covers.map((src) => <img key={src} src={src} alt="" />)}
            </a>
          )}
          <div className="fd-ticket" key={`k-${slide.key}`}>
            <b>{c ? c.day : isDonate ? "1,5%" : offer?.priceShort}</b><span>{c ? c.month : isDonate ? "PIT" : "zł"}</span>
          </div>
          {n > 1 && (
            <button type="button" className="fd-peek" onClick={() => go(1)} aria-label={`Następny slajd: ${next.name}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={next.image} alt="" />
            </button>
          )}
        </div>
      </div>

      {n > 1 && (
        <div className="fd-hero-nav">
          <button type="button" className="fd-arrow" onClick={() => go(-1)} aria-label={`Poprzedni slajd: ${prev.name}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <span className="fd-count"><b>{pad(i + 1)}</b> / {pad(n)}</span>
          <button type="button" className="fd-arrow" onClick={() => go(1)} aria-label={`Następny slajd: ${next.name}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <ol className="fd-dots" aria-label="Wybierz slajd">
            {slides.map((x, j) => (
              <li key={x.key}><button type="button" aria-current={j === i} aria-label={x.label} onClick={() => { setDir(j > i ? 1 : -1); setI(j); }} /></li>
            ))}
          </ol>
        </div>
      )}
      <ConcertDialog c={open} onClose={() => setOpen(null)} />
    </section>
    <DonationModal open={donate} onClose={() => setDonate(false)} />
    </>
  );
}
