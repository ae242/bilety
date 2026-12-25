import { SHOP_ARTICLES, TICKETS_HOME } from "@/lib/domain";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { availability, getEvents, getOtherEvents, salesEnded, soonLabel, type EventFull } from "@/lib/data";
import { CONCERTS } from "@/lib/concerts";
import { ALBUMS, ARTIST, BIO, EN_SUMMARY, FACTS, MUSIC, POLAND, VENUES } from "@/lib/content";
import { artist, breadcrumbs, faq, faqPage, jsonLdScript, musicEvent, organization, presale, site, website } from "@/lib/seo";
import { TZ, time, zl } from "@/lib/format";
import { liveArticles } from "@/lib/articles";


export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "Jesse Cook w Polsce 2027 – bilety: Wrocław 28.11, Warszawa 1.12" },
  description:
    "Bilety na koncerty Jessego Cooka: Wrocław, NFM 28.11.2027 (w urodziny artysty) i Warszawa, Filharmonia Narodowa 1.12.2027. Wybór miejsca, e-bilet z kodem QR.",
  alternates: { canonical: TICKETS_HOME },
  keywords: ["Jesse Cook", "Jesse Cook koncert", "Jesse Cook Polska", "Jesse Cook Wrocław", "Jesse Cook Warszawa", "Jesse Cook bilety", "nuevo flamenco", "koncert gitarowy 2027", "NFM", "Filharmonia Narodowa"],
  openGraph: {
    type: "website", locale: "pl_PL", siteName: "Jesse Cook w Polsce 2027", url: TICKETS_HOME,
    title: "Jesse Cook w Polsce 2027 – Wrocław i Warszawa",
    description: "Mistrz nuevo flamenco na żywo: 28.11 NFM Wrocław (w urodziny artysty) i 1.12 Filharmonia Narodowa. Bilety z wyborem miejsca.",
    images: [{ url: "/img/jesse-cook-16x9.jpg", width: 1920, height: 1080, alt: "Jesse Cook z gitarą flamenco" }],
  },
  twitter: { card: "summary_large_image", title: "Jesse Cook w Polsce 2027", description: "28.11 Wrocław NFM · 1.12 Warszawa Filharmonia Narodowa – bilety", images: ["/img/jesse-cook-16x9.jpg"] },
};

const fmtDay = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "2-digit", month: "2-digit" }).format(new Date(iso));
const fmtWeek = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
const isBirthday = (e: EventFull) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, month: "2-digit", day: "2-digit" }).format(new Date(e.starts_at)) === ARTIST.birthDate.slice(5);
const minPrice = (e: EventFull) => Math.min(...e.categories.map((c) => c.price_grosze));

const SOON = { label: "Sprzedaż wkrótce", cls: "soon" };

function stock(free: number, total: number) {
  if (free === 0) return { label: "Wyprzedane", cls: "out" };
  const r = free / Math.max(1, total);
  if (r < 0.1) return { label: `Ostatnie ${free} miejsc`, cls: "low" };
  if (r < 0.35) return { label: "Zostało niewiele miejsc", cls: "low" };
  return { label: "Bilety dostępne", cls: "ok" };
}

export default async function Home() {
  const [events, others] = await Promise.all([getEvents(), getOtherEvents().catch(() => [] as EventFull[])]);
  const soon = presale(events);
  const hasOthers = others.some((o) => CONCERTS[o.slug]);
  const avail = await Promise.all(events.map((e) => availability(e.slug)));
  const qa = faq(events);
  const graph = [
    organization(), website(), ...artist(),
    ...events.map((e, i) => musicEvent(e, avail[i])),
    faqPage(qa),
    breadcrumbs([{ name: "Jesse Cook w Polsce 2027", url: `${site()}${TICKETS_HOME}` }]),
  ];

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />

      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-in">
          <div className="hero-img">
            <Image src="/img/jesse-cook-1x1.jpg" alt="Jesse Cook – kanadyjski gitarzysta nuevo flamenco – z gitarą" width={1080} height={1080} priority sizes="(max-width: 900px) 100vw, 50vw" />
          </div>
          <div className="hero-txt">
            <p className="kicker">Nuevo flamenco · Kanada · trasa 2027</p>
            <h1 id="hero-h" className="hero-h">Jesse Cook <span>w Polsce</span></h1>
            <p className="hero-lead">Gitarowy wirtuoz, laureat nagrody Juno, który łączy flamenco i rumbę z jazzem i muzyką świata. Dwa wieczory w dwóch najpiękniejszych salach koncertowych kraju.</p>
            <div className="tix">
              {events.map((e, i) => {
                const s = e.sales_open ? stock(avail[i].free, avail[i].total) : { ...SOON, label: soonLabel(e) };
                return (
                  <Link key={e.slug} href={`/${e.slug}`} className="tix-card">
                    <div className="tix-date">{fmtDay(e.starts_at)}<small>{new Date(e.starts_at).getFullYear()}</small></div>
                    <div className="tix-body">
                      <b>{e.venue.city}</b>
                      <span>{e.venue.name}</span>
                      <span className="tix-meta">{fmtWeek(e.starts_at).split(",")[0]}, godz. {time(e.starts_at)}{e.show_prices ? ` · od ${zl(minPrice(e))}` : ""}</span>
                      {isBirthday(e) && <span className="tix-bday">W dniu urodzin artysty</span>}
                    </div>
                    <span className={`tix-stock ${s.cls}`}>{s.label}</span>
                    <span className="tix-cta">{e.sales_open ? "Wybierz miejsca →" : "Szczegóły koncertu →"}</span>
                  </Link>
                );
              })}
            </div>
            <p className="hero-note">{soon ? "Sprzedaż biletów ruszy wkrótce · wybór miejsca na planie sali · e-bilet z kodem QR na e-mail" : "Oficjalna sprzedaż · wybór miejsca na planie sali · e-bilet z kodem QR na e-mail"}</p>
          </div>
        </div>
      </section>

      <section className="facts" aria-label="Jesse Cook w liczbach">
        <div className="wrap facts-in">
          {FACTS.map((f) => <div key={f.value}><b>{f.value}</b><span>{f.label}</span></div>)}
        </div>
      </section>

      <section id="koncerty" className="sec">
        <div className="wrap">
          <p className="eyebrow">Koncerty 2027</p>
          <h2 className="sec-h">Dwa wieczory, dwie wyjątkowe sale</h2>
          <div className="venues">
            {events.map((e, i) => {
              const v = VENUES[e.venue.slug];
              const s = e.sales_open ? stock(avail[i].free, avail[i].total) : { ...SOON, label: soonLabel(e) };
              return (
                <article key={e.slug} className="venue">
                  <div className="venue-head">
                    <div className="venue-date"><b>{fmtDay(e.starts_at)}</b><span>{fmtWeek(e.starts_at)}</span></div>
                    <span className={`tix-stock ${s.cls}`}>{s.label}</span>
                  </div>
                  <h3>{e.venue.city} · {e.venue.name}</h3>
                  <p className="venue-sub">{e.venue.hall} · {e.venue.street} · koncert {time(e.starts_at)}{e.doors_at ? `, wejście od ${time(e.doors_at)}` : ""}</p>
                  {isBirthday(e) && <p className="bday-line">28 listopada Jesse Cook kończy 63 lata – zagra dla Wrocławia w swoje urodziny.</p>}
                  {v && <p>{v.about}</p>}
                  {v && <p className="muted small">{v.access} <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.mapsQuery)}`} target="_blank" rel="noreferrer" aria-label={`Mapa: ${e.venue.name} (otwiera Google Maps)`}>Mapa ↗</a></p>}
                  {e.show_prices
                    ? <ul className="prices" aria-label="Ceny biletów">
                        {e.categories.map((c) => <li key={c.code}><i style={{ background: c.color }} />{c.name}<b>{zl(c.price_grosze)}</b></li>)}
                      </ul>
                    : <p className="soon-note">Ceny biletów ogłosimy wraz ze startem sprzedaży.</p>}
                  <Link href={`/${e.slug}`} className={`btn block${e.sales_open ? "" : " ghost"}`}>{e.sales_open ? `Kup bilety – ${e.venue.city}` : `Szczegóły koncertu – ${e.venue.city}`}</Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {hasOthers && (
        <section id="inne-koncerty" className="sec sec-alt" aria-labelledby="inne-h">
          <div className="wrap">
            <p className="eyebrow">Inne koncerty</p>
            <h2 id="inne-h" className="sec-h">Polecamy również</h2>
            <div className="oc-grid">
              {others.filter((o) => CONCERTS[o.slug]).map((o) => {
                const c = CONCERTS[o.slug];
                const ended = salesEnded(o);
                const s = ended ? { label: "Sprzedaż online zakończona", cls: "soon" } : o.sales_open ? { label: "Bilety dostępne", cls: "ok" } : { ...SOON, label: soonLabel(o) };
                return (
                  <Link key={o.slug} href={`/${o.slug}`} className="oc">
                    <Image src={c.square} alt={c.hero.alt} width={400} height={400} sizes="(max-width: 560px) 100vw, 200px" />
                    <div className="oc-body">
                      <p className="eyebrow" style={{ margin: 0 }}>{fmtWeek(o.starts_at)}, godz. {time(o.starts_at)}</p>
                      <h3>{c.artist} – {c.program}</h3>
                      <span className="oc-meta">{c.tagline} · {o.venue.name}, {o.venue.city}</span>
                      <span className="oc-meta">Bilety nienumerowane{o.show_prices && o.categories[0] ? ` · ${zl(o.categories[0].price_grosze)} w przedsprzedaży` : ""}</span>
                      <span className={`tix-stock ${s.cls}`}>{s.label}</span>
                      <span className="oc-cta">Szczegóły i bilety →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section id="o-artyscie" className={hasOthers ? "sec" : "sec sec-alt"}>
        <div className="wrap about">
          <div className="about-txt">
            <p className="eyebrow">O artyście</p>
            <h2 className="sec-h">Kim jest Jesse Cook?</h2>
            {BIO.map((p, i) => <p key={i} className={i === 0 ? "lead" : undefined}>{p}</p>)}
          </div>
          <aside className="about-card" aria-label="Jesse Cook w skrócie">
            <h3>W skrócie</h3>
            <dl>
              <dt>Urodzony</dt><dd>28 listopada 1964, Paryż</dd>
              <dt>Pochodzenie</dt><dd>Kanada (Toronto)</dd>
              <dt>Gatunek</dt><dd>nuevo flamenco, rumba flamenca, world music, jazz</dd>
              <dt>Nagrody</dt><dd>Juno 2001, Gemini, Acoustic Guitar Player&apos;s Choice (srebro, 2009)</dd>
              <dt>Najnowszy album</dt><dd>Past the Breakwater (2026)</dd>
            </dl>
            <div className="row">
              <a className="btn sm" href={ARTIST.spotify} target="_blank" rel="noreferrer">Posłuchaj na Spotify</a>
              <a className="btn sm ghost" href={ARTIST.youtube} target="_blank" rel="noreferrer">YouTube</a>
            </div>
            <p className="small muted" style={{ marginBottom: 0 }}>Oficjalna strona: <a href={ARTIST.official} target="_blank" rel="noreferrer">jessecook.com</a></p>
          </aside>
        </div>
      </section>

      <section id="muzyka" className={hasOthers ? "sec sec-alt" : "sec"}>
        <div className="wrap music">
          <div>
            <p className="eyebrow">Muzyka</p>
            <h2 className="sec-h">{MUSIC.title}</h2>
            {MUSIC.paragraphs.map((p, i) => <p key={i} className={i === 0 ? "lead" : undefined}>{p}</p>)}
            <ul className="tags">{MUSIC.keywords.map((k) => <li key={k}>{k}</li>)}</ul>
          </div>
          <div id="dyskografia">
            <h3 className="disc-h">Dyskografia – albumy studyjne</h3>
            <ol className="disc">
              {ALBUMS.map((a) => <li key={a.title}><span>{a.year}</span><div><b>{a.title}</b><small>{a.note}</small></div></li>)}
            </ol>
          </div>
        </div>
      </section>

      <section id="polska" className="sec sec-dark">
        <div className="wrap poland">
          <div>
            <p className="eyebrow">Wraca do Polski</p>
            <h2 className="sec-h">{POLAND.title}</h2>
            {POLAND.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <div className="sto-lat" aria-hidden="true"><b>28.11</b><span>Sto lat,<br />Jesse!</span></div>
        </div>
      </section>

      <section id="aktualnosci" className="sec sec-alt">
        <div className="wrap">
          <p className="eyebrow">Aktualności</p>
          <h2 className="sec-h">Przed koncertem warto przeczytać</h2>
          <div className="news-grid">
            {(await liveArticles(SHOP_ARTICLES)).slice(0, 3).map((a) => (
              <article key={a.slug} className="news-card">
                <p className="news-meta">{a.section}{a.city ? ` · ${a.city}` : ""}</p>
                <h3><Link href={`/aktualnosci/${a.slug}`}>{a.title}</Link></h3>
                <p>{a.lead}</p>
              </article>
            ))}
          </div>
          <p style={{ marginTop: 18 }}><Link href="/aktualnosci">Wszystkie aktualności →</Link> · <Link href="/dla-mediow">Dla mediów</Link></p>
        </div>
      </section>

      <section id="faq" className="sec">
        <div className="wrap faq">
          <p className="eyebrow">Pytania i odpowiedzi</p>
          <h2 className="sec-h">Najczęściej zadawane pytania</h2>
          {qa.map((f, i) => (
            <details key={i} open={i === 0}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="sec sec-alt" lang="en" aria-label="In English">
        <div className="wrap" style={{ maxWidth: 860 }}>
          <p className="eyebrow">In English</p>
          <h2 className="sec-h" style={{ fontSize: "clamp(26px,3vw,34px)" }}>Jesse Cook live in Poland 2027</h2>
          <p>{EN_SUMMARY}</p>
        </div>
      </section>

      <section className="final">
        <div className="wrap final-in">
          <h2>Do zobaczenia na koncercie</h2>
          <div className="row" style={{ justifyContent: "center" }}>
            {events.map((e) => <Link key={e.slug} href={`/${e.slug}`} className="btn">{e.venue.city} · {fmtDay(e.starts_at)}</Link>)}
          </div>
        </div>
      </section>
    </main>
  );
}
