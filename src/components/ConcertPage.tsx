import { TICKETS_HOME, ticketsAnchor } from "@/lib/domain";
import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import GaPicker from "@/components/GaPicker";
import type { EventFull } from "@/lib/data";
import { priceChange, salesEnded, salesNotStarted, soonLabel, whenPl } from "@/lib/data";
import type { ConcertContent } from "@/lib/concerts";
import { dateLong, time, zl } from "@/lib/format";

/** Strona koncertu spoza cyklu Jesse Cook – bilety nienumerowane. */
export default function ConcertPage({ e, c, jsonLd, shipping }: { e: EventFull; c: ConcertContent; jsonLd: string; shipping?: import("./DeliveryFields").ShipOption[] }) {
  const cat = e.categories[0];
  const ended = salesEnded(e);
  const open = e.sales_open && !ended;
  const door = c.doorPriceGrosze ? `W dniu koncertu bilety przy wejściu: ${zl(c.doorPriceGrosze)} (jeśli zostaną wolne miejsca).` : undefined;
  // koniec o północy pokazujemy jako „20 lutego 2027, 23:59”, nie „21 lutego, 00:00”
  const midnight = e.sales_end && new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" }).format(new Date(e.sales_end)) === "00:00";
  const endLabel = e.sales_end ? whenPl(new Date(new Date(e.sales_end).getTime() - (midnight ? 60000 : 0)).toISOString()) : null;
  const notYet = salesNotStarted(e);
  const pc = priceChange(e);
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.venue.mapsQuery)}`;

  return (
    <main className="cp">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <section className="cp-hero">
        <Image src={c.hero.src} alt={c.hero.alt} fill priority fetchPriority="high" sizes="(max-width: 900px) 85vw, 100vw" className="cp-hero-bg" />
        <div className="cp-hero-in wrap">
          <nav className="crumbs" aria-label="Ścieżka"><Link href="/">Strona główna</Link> <span aria-hidden="true">/</span> <Link href={ticketsAnchor("inne-koncerty")}>Inne koncerty</Link> <span aria-hidden="true">/</span> <span>{c.artistShort}</span></nav>
          <p className="kicker">{c.kicker}</p>
          <h1>{c.artist}<span>{c.program}</span></h1>
          <p className="cp-tag">{c.tagline}</p>
          <p className="ehero-date">{dateLong(e.starts_at)} · godz. {time(e.starts_at)}{e.doors_at ? ` · wejście od ${time(e.doors_at)}` : ""}</p>
          <p className="ehero-venue">{e.venue.name} · {e.venue.street}, {e.venue.city}</p>
          <div className="chips">
            {e.show_prices && cat && <span>Przedsprzedaż {zl(cat.price_grosze)}</span>}
            {e.reduced_enabled && cat?.reduced_price_grosze != null && <span>Ulgowy {zl(cat.reduced_price_grosze)}</span>}
            {door && c.doorPriceGrosze && <span>W dniu koncertu {zl(c.doorPriceGrosze)}</span>}
            <span>Bilety nienumerowane</span>
            {!e.sales_open && !ended && <span className="gold">{soonLabel(e)}</span>}
            {ended && <span className="gold">Sprzedaż online zakończona</span>}
          </div>
          <a href="#bilety" className="btn" style={{ marginTop: 22 }}>{open ? "Kup bilety" : "Bilety"}</a>
        </div>
      </section>

      <section className="facts" aria-label={`${c.artistShort} w skrócie`}>
        <div className="wrap facts-in">
          {c.facts.map((f) => <div key={f.label}><b>{f.value}</b><span>{f.label}</span></div>)}
        </div>
      </section>

      <section className="sec">
        <div className="wrap about">
          <div className="about-txt">
            <p className="eyebrow">O koncercie</p>
            <h2 className="sec-h">{c.program} – {c.tagline.toLowerCase()}</h2>
            <p className="lead">{c.lead}</p>
            {c.bio.map((p, i) => <p key={i}>{p}</p>)}
            <h3 style={{ marginTop: 26 }}>Na scenie</h3>
            <ul className="tags">{c.instruments.map((k) => <li key={k}>{k}</li>)}</ul>
            {c.videos.length > 0 && <>
              <h3 style={{ marginTop: 26 }}>Posłuchaj przed koncertem</h3>
              <ul className="cp-videos">
                {c.videos.map((v) => <li key={v.url}><a href={v.url} target="_blank" rel="noreferrer"><span aria-hidden="true">▶</span> {v.title}<small>YouTube ↗</small></a></li>)}
              </ul>
            </>}
          </div>
          <div id="bilety" className="cp-buy">
            <GaPicker
              slug={e.slug} title={e.title} maxPerOrder={e.max_per_order} category={cat} salesOpen={e.sales_open} salesEnded={ended} showPrices={e.show_prices}
              soonNote={`${e.show_prices && cat ? `Cena w przedsprzedaży online: ${zl(cat.price_grosze)}, bez prowizji. ` : ""}Pytania i zamówienia grupowe: ${c.contact.info}.`}
              doorNote={door}
              soonTitle={notYet ? soonLabel(e) : undefined}
              reduced={e.reduced_enabled && cat?.reduced_price_grosze != null ? { price: cat.reduced_price_grosze, info: e.reduced_info } : undefined}
              shipping={shipping}
            />
            <div className="about-card cp-side">
              <h3>Bilety w skrócie</h3>
              <dl>
                <dt>Przedsprzedaż</dt><dd>{e.show_prices && cat ? `${zl(cat.price_grosze)} online, bez prowizji` : "cena wkrótce"}</dd>
                {e.reduced_enabled && cat?.reduced_price_grosze != null && <><dt>Ulgowy</dt><dd>{zl(cat.reduced_price_grosze)} online{e.reduced_info ? ` (${e.reduced_info})` : ""}</dd></>}
                {pc && pc.cats.map((x) => <Fragment key={x.name}><dt>Od {whenPl(pc.at)}</dt><dd>{zl(x.to)} online</dd></Fragment>)}
                {notYet && <><dt>Sprzedaż online od</dt><dd>{whenPl(e.sales_from!)}</dd></>}
                {c.doorPriceGrosze && <><dt>W dniu koncertu</dt><dd>{zl(c.doorPriceGrosze)} przy wejściu</dd></>}
                {e.sales_end && <><dt>Online do</dt><dd>{endLabel}</dd></>}
                <dt>Miejsca</dt><dd>nienumerowane, wolny wybór</dd>
                <dt>Bilet</dt><dd>e-bilet PDF z kodem QR</dd>
              </dl>
              {c.otherSellers.length > 0 && <p className="small muted" style={{ margin: 0 }}>Bilety także w: {c.otherSellers.map((s, i) => <span key={s.url}>{i ? ", " : ""}<a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></span>)}.</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="sec sec-alt" aria-labelledby="galeria-h">
        <div className="wrap">
          <p className="eyebrow">Galeria</p>
          <h2 id="galeria-h" className="sec-h">{c.artistShort} na scenie</h2>
          <div className="cp-gal">
            {c.gallery.map((g) => (
              <figure key={g.src} className={g.h > g.w ? "tall" : undefined}>
                <Image src={g.src} alt={g.alt} width={g.w} height={g.h} sizes="(max-width: 700px) 100vw, 33vw" loading="lazy" />
                {g.credit && <figcaption>{g.credit}</figcaption>}
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap about">
          <div className="about-txt">
            <p className="eyebrow">Miejsce koncertu</p>
            <h2 className="sec-h">{e.venue.name}</h2>
            <p className="lead">{c.venue.about}</p>
            <p>{c.venue.access} <a href={maps} target="_blank" rel="noreferrer" aria-label={`Zobacz na mapie: ${e.venue.name} (otwiera Google Maps)`}>Zobacz na mapie ↗</a></p>
            <h3 style={{ marginTop: 28 }}>Kontakt</h3>
            <p>Informacje i zamówienia niestandardowe: <a href={`mailto:${c.contact.info}`}>{c.contact.info}</a>.
              {c.contact.press && <><br />Kontakt dla prasy: {c.contact.press.name}, <a href={`tel:+48${c.contact.press.phone.replace(/\s/g, "")}`}>{c.contact.press.phone}</a>, <a href={`mailto:${c.contact.press.email}`}>{c.contact.press.email}</a>.</>}</p>
          </div>
          <div className="faq about-card" style={{ padding: 20 }}>
            <h3>Pytania o bilety</h3>
            {c.faq.map((f, i) => <details key={i} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="final">
        <div className="wrap final-in">
          <h2>{c.artistShort} · {new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(e.starts_at))} · {e.venue.name}</h2>
          <div className="row" style={{ justifyContent: "center" }}>
            <a href="#bilety" className="btn">{open ? "Kup bilety" : "Bilety"}</a>
            <Link href={TICKETS_HOME} className="btn ghost">Jesse Cook w Polsce 2027</Link>
          </div>
          <p className="small" style={{ opacity: 0.6, marginTop: 22 }}>{c.credits}</p>
        </div>
      </section>
    </main>
  );
}
