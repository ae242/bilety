import { SHOP_ARTICLES, TICKETS_HOME } from "@/lib/domain";
import type { Metadata } from "next";
import Image from "next/image";
import { cdnImg } from "@/lib/imageLoader";
import Link from "next/link";
import { getEvents } from "@/lib/data";
import { ALBUMS, ARTIST, BIO, FACTS, VENUES } from "@/lib/content";
import { liveArticles } from "@/lib/articles";

import { breadcrumbs, jsonLdScript, organization, presale, priceRange, site } from "@/lib/seo";
import { dateLong, time } from "@/lib/format";
import { env } from "@/lib/env";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: "Dla mediów – Jesse Cook w Polsce 2027: komunikat, zdjęcia, informacje" },
  description: "Biuro prasowe koncertów Jessego Cooka we Wrocławiu i Warszawie 2027: komunikat prasowy, notka do kalendarzy wydarzeń, zdjęcia do pobrania, fakty i kontakt z organizatorem.",
  alternates: { canonical: "/dla-mediow" },
  openGraph: { type: "website", url: "/dla-mediow", title: "Dla mediów – Jesse Cook w Polsce 2027", locale: "pl_PL", siteName: "Jesse Cook w Polsce 2027", images: [{ url: "/img/jesse-cook-16x9.jpg", width: 1920, height: 1080, alt: "Jesse Cook z gitarą" }] },
  twitter: { card: "summary_large_image", images: ["/img/jesse-cook-16x9.jpg"] },
};

const PHOTOS = [
  { file: "/img/jesse-cook-1x1.jpg", label: "Kwadrat 1080 × 1080 px (Instagram, portale)" },
  { file: "/img/jesse-cook-16x9.jpg", label: "Poziome 1920 × 1080 px (artykuły, ekrany)" },
  { file: "/img/jesse-cook-4x3.jpg", label: "Poziome 1440 × 1080 px" },
];

export default async function Press() {
  const events = await getEvents();
  const org = env.organizer();
  const soon = presale(events);
  const support = process.env.SUPPORT_EMAIL;
  const short = `Jesse Cook – kanadyjski mistrz nuevo flamenco, laureat nagrody Juno – zagra w Polsce: ${events.map((e) => `${e.venue.city}, ${e.venue.name} (${dateLong(e.starts_at)}, ${time(e.starts_at)})`).join(" oraz ")}. ${soon ? `Sprzedaż biletów ruszy wkrótce: ${site().replace("https://", "")}.` : `Bilety ${events[0] ? priceRange(events[0]) : ""}: ${site().replace("https://", "")}.`}`;
  const graph = [organization(), breadcrumbs([{ name: "Jesse Cook w Polsce 2027", url: `${site()}${TICKETS_HOME}` }, { name: "Dla mediów", url: `${site()}/dla-mediow` }])];

  return (
    <main className="sec">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <div className="wrap article" style={{ maxWidth: 940 }}>
        <nav className="crumbs2" aria-label="Ścieżka"><Link href={TICKETS_HOME}>Jesse Cook w Polsce</Link> / <span>Dla mediów</span></nav>
        <p className="eyebrow">Biuro prasowe</p>
        <h1 className="article-h">Jesse Cook w Polsce 2027 – informacje dla mediów</h1>
        <p className="lead">Wszystko, czego potrzebuje redakcja, portal miejski albo kalendarz wydarzeń: gotowa notka, komunikat prasowy, fakty o artyście, zdjęcia i kontakt. Materiały można cytować i publikować z linkiem do sprzedaży biletów.</p>

        <h2>Notka do kalendarza wydarzeń</h2>
        <div className="copybox"><p>{short}</p></div>

        <h2>Terminy i miejsca</h2>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Miasto</th><th>Data i godzina</th><th>Miejsce</th><th>Bilety</th><th>Link</th></tr></thead>
            <tbody>{events.map((e) => (
              <tr key={e.slug}>
                <td>{e.venue.city}</td>
                <td>{dateLong(e.starts_at)}, {time(e.starts_at)}{e.doors_at ? <span className="sub">wejście od {time(e.doors_at)}</span> : null}</td>
                <td>{e.venue.name}, {e.venue.hall}<span className="sub">{e.venue.street}</span></td>
                <td>{e.show_prices ? priceRange(e) : "ceny wkrótce"}{!e.sales_open && <span className="sub">sprzedaż ruszy wkrótce</span>}</td>
                <td><Link href={`/${e.slug}`}>{site().replace("https://", "")}/{e.slug}</Link></td>
              </tr>
            ))}</tbody>
          </table>
        </div>

        <h2>Komunikat prasowy</h2>
        <div className="copybox">
          <p><b>Jesse Cook wraca do Polski. Koncert we Wrocławiu w dniu urodzin artysty</b></p>
          <p>{BIO[0]}</p>
          <p>Pod koniec 2027 roku kanadyjski gitarzysta da w Polsce dwa koncerty: {events.map((e) => `${dateLong(e.starts_at)} w ${e.venue.name} (${e.venue.city})`).join(", a ")}. Wrocławski występ przypada dokładnie w dniu 63. urodzin artysty.</p>
          <p>{BIO[2]}</p>
          <p>{BIO[3]}</p>
          <p>{soon ? <>Sprzedaż biletów ruszy wkrótce na {site().replace("https://", "")} – z wyborem miejsca na planie sali; ceny zostaną ogłoszone wraz ze startem sprzedaży.</> : <>Bilety w cenach {events[0] ? priceRange(events[0]) : ""} są dostępne na {site().replace("https://", "")} z wyborem miejsca na planie sali.</>} Organizator: {org.name}.</p>
        </div>

        <h2>Fakty w skrócie</h2>
        <ul>
          <li>Urodzony 28 listopada 1964 w Paryżu, wychowany w Toronto (Kanada).</li>
          <li>Gatunek: {ARTIST.genres.join(", ")}.</li>
          {FACTS.map((f) => <li key={f.value}><b>{f.value}</b> – {f.label}</li>)}
          <li>Najnowszy album: „{ALBUMS[ALBUMS.length - 1].title}” ({ALBUMS[ALBUMS.length - 1].year}).</li>
          <li>Oficjalna strona: <a href={ARTIST.official}>jessecook.com</a></li>
        </ul>

        <h2>Sale koncertowe</h2>
        {events.map((e) => VENUES[e.venue.slug] && <p key={e.slug}><b>{e.venue.name} ({e.venue.city}).</b> {VENUES[e.venue.slug].about}</p>)}

        <h2>Zdjęcia do pobrania</h2>
        <p className="small muted">Podpis: „Jesse Cook. Fot. materiały prasowe artysty”. Zdjęcia wyłącznie do publikacji związanych z koncertami.</p>
        <ul className="photos">
          {PHOTOS.map((p) => <li key={p.file}><a href={cdnImg(p.file)} download><Image src={p.file} alt="Jesse Cook z gitarą" width={360} height={240} sizes="200px" /><span>{p.label}</span></a></li>)}
        </ul>

        <h2>Artykuły do wykorzystania</h2>
        <ul>{(await liveArticles(SHOP_ARTICLES)).map((a) => <li key={a.slug}><Link href={`/aktualnosci/${a.slug}`}>{a.title}</Link></li>)}</ul>
        <p className="small">Kanał RSS z aktualnościami: <a href="/rss.xml">{site().replace("https://", "")}/rss.xml</a></p>

        <h2>Kontakt dla mediów</h2>
        <p>{org.name}<br />{org.details}{support ? <><br /><a href={`mailto:${support}`}>{support}</a></> : null}</p>
        <p className="small muted">Akredytacje prasowe, wywiady i bilety dla mediów – prosimy o kontakt z organizatorem.</p>
      </div>
    </main>
  );
}
