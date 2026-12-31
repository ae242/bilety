import Link from "next/link";
import { FD_ARTICLES, MERGED, NAV } from "@/lib/domain";
import Image from "next/image";
import { fdCalendar, fdConcerts } from "@/lib/fandango-view";
import { ADVENTURE, FD_EMAIL, FD_GTM, fdJsonLd, FD_PARTNERS, FESTIVAL, PLACES, LINK } from "@/lib/fandango";
import { CONTACT, mailingAddress } from "@/lib/contact";
import { HISTORY, ORG_FACTS, ORG_SAME_AS, PEOPLE } from "@/lib/org";
import { CONCERTS } from "@/lib/concerts";
import { ARTIST } from "@/lib/content";
import Analytics, { ConsentLink } from "@/components/Analytics";
import Motion from "./Motion";
import ThemeToggle from "@/components/ThemeToggle";
import MobileMenu from "./MobileMenu";
import NewsletterForm from "./NewsletterForm";
import DonationDialog, { DonationPopup } from "./DonationDialog";
import HeroCarousel from "./HeroCarousel";
import TicketRail from "./TicketRail";
import Calendar from "./Calendar";
import FestivalProgram from "./FestivalProgram";
import EditionCard from "./EditionCard";
import { EDITIONS } from "@/lib/festival-editions";
import Gallery, { type Shot } from "./Gallery";
import { liveArticles } from "@/lib/articles";
import { articleImage } from "@/lib/news";
import { TZ, zl } from "@/lib/format";
import { DISCS, shopBundle, shopProducts } from "@/lib/shop";

const R = "/img/restecki";
const A = "/img/artykuly";
const JP = "fot. Jarek Pępkowski";
const KP = "fot. Kuba Pitner";
const MW = "fot. Michał Walczak";
/** Zdjęcia z Google Drive Fandango Polska: „Mujeres Flamencas” (8.03.2026), Jesse Cook w NFM (2018), Piotr „Restek” Restecki. */
const SHOTS: Shot[] = [
  { src: `${A}/mf-falbany.jpg`, label: "Mujeres Flamencas – Sala Witrażowa, 8 marca 2026", alt: "Tancerka flamenco w zielonej sukni z falbanami wiruje z kastanietami, obok śpiewaczka i gitarzystka", credit: KP, wide: true, tall: true },
  { src: `${A}/nfm18-scena-swiatla.jpg`, label: "Jesse Cook w NFM, listopad 2018", alt: "Snopy białego światła nad sceną Sali Głównej NFM, na środku Jesse Cook z gitarą i zespół", credit: JP, wide: true },
  { src: `${A}/restek-ulica.jpg`, label: "Restek i gitara rezofoniczna", alt: "Piotr Restecki gra na metalowej gitarze rezofonicznej w bramie kamienicy", credit: MW, tall: true },
  { src: `${A}/mf-tancerka.jpg`, label: "Isabel Alarcón z kastanietami", alt: "Tancerka flamenco w zielonej sukni z kastanietami, czerwone światło na ceglanej ścianie", credit: KP },
  { src: `${A}/nfm18-restek.jpg`, label: "Restek na scenie NFM, 2018", alt: "Piotr Restecki w czerwonej marynarce gra na gitarze akustycznej na scenie NFM", credit: JP },
  { src: `${A}/mf-spiew-gitara.jpg`, label: "Sara Castellano Rodríguez i Francesca Turchetti", alt: "Śpiewaczka w białym szalu przy mikrofonie, obok gitarzystka gra na gitarze flamenco", credit: KP, wide: true },
  { src: `${A}/cook-zespol.jpg`, label: "Jesse Cook z zespołem", alt: "Jesse Cook siedzi na stołku z gitarą flamenco w świetle reflektorów, za nim muzycy", credit: JP, tall: true },
  { src: `${R}/restecki-harp-guitar.jpg`, label: "Restek – gitara harfowa", alt: "Piotr Restecki gra na gitarze harfowej w turkusowym świetle" },
  { src: `${A}/mf-kastaniety.jpg`, label: "Kastaniety w Starym Klasztorze", alt: "Uniesione ręce tancerki z kastanietami, w tle uśmiechnięta śpiewaczka", credit: KP },
  { src: `${A}/nfm18-publicznosc.jpg`, label: "Pełna Sala Główna NFM przed koncertem Cooka", alt: "Pełna widownia Sali Głównej NFM: parter i balkony", credit: JP, wide: true },
  { src: `${A}/restek-chiny-scena.jpg`, label: "Restek po koncercie w Chinach", alt: "Piotr Restecki w czerwonej koszuli z gitarą pokrytą podpisami, za nim scena i słuchacze", credit: "fot. materiały prasowe artysty" },
  { src: `${A}/restek-drej-portret.jpg`, label: "Restek przy gitarze", alt: "Piotr Restecki pochylony nad gitarą akustyczną, gra z kapodastrem", credit: "fot. Tomasz Drej", tall: true },
  { src: `${A}/mf-trio-scena.jpg`, label: "Taniec, śpiew i gitara – Mujeres Flamencas", alt: "Tancerka w zielonej sukni tańczy, śpiewaczka wybija palmas, gitarzystka gra", credit: KP, wide: true },
  { src: `${A}/nfm18-final.jpg`, label: "Finał koncertu Jessego Cooka w NFM", alt: "Jesse Cook i zespół na krawędzi sceny NFM, muzycy klaszczą", credit: JP },
  { src: `${R}/restecki-handpan.jpg`, label: "Restek i handpan", alt: "Piotr Restecki gra na handpanie", credit: "fot. Michał Leszczyński" },
  { src: `${A}/mf-portret.jpg`, label: "Artystki Mujeres Flamencas po koncercie", alt: "Trzy artystki siedzą razem na krawędzi sceny i uśmiechają się", credit: KP, wide: true },
  { src: `${R}/art-mleczarnia-scena.jpg`, label: "Restek w Mleczarni, Wrocław", alt: "Piotr Restecki na scenie Klubokawiarni Mleczarnia" },
  { src: `${A}/restek-guitar-day-2013.jpg`, label: "Guitar Day 2013, Wrocław", alt: "Piotr Restecki z gitarą akustyczną na scenie w świetle reflektorów", credit: "fot. Andrzej Olechnowski", wide: true },
  { src: `${A}/cook-2010-cajon.jpg`, label: "Jesse Cook i cajón, 2010", alt: "Jesse Cook gra na gitarze, obok uśmiechnięty perkusista gra na cajonie", credit: JP },
  { src: `${A}/nfm18-uklon.jpg`, label: "Jesse Cook dziękuje publiczności NFM", alt: "Jesse Cook z rozłożoną ręką dziękuje publiczności, w pierwszych rzędach ludzie klaszczą", credit: JP },
];

const ico = {
  fb: <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M14 8h2.5V4.5H14c-2.2 0-3.8 1.7-3.8 3.9V10H8v3.5h2.2V20h3.6v-6.5h2.5L17 10h-3.2V8.6c0-.4.2-.6.6-.6z" fill="currentColor" /></svg>,
  ig: <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" /></svg>,
  play: <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>,
};

export default async function FandangoPage({ variant }: { variant: "a" | "b" }) {
  const concerts = await fdConcerts();
  const cal = fdCalendar(concerts);
  const kasia = PEOPLE["katarzyna-krzysztyniak"];
  const restek = CONCERTS["piotr-restecki-wroclaw-2027"];
  const videos = [
    ...(restek?.videos ?? []).map((v, j) => ({ ...v, who: "Piotr „Restek” Restecki", img: j ? `${R}/art-fingerstyle.jpg` : `${R}/restecki-harp-guitar.jpg` })),
    { title: "Kanał Jessego Cooka – koncerty i teledyski", url: ARTIST.youtube, who: "Jesse Cook", img: "/img/jesse-cook-16x9.jpg" },
  ].slice(0, 3);
  const now = new Date().toISOString();
  const next = concerts[0];
  const onSale = concerts.filter((c) => c.onSale).length;
  const soon = concerts.filter((c) => c.upcoming).length;
  const plKoncert = (n: number) => (n === 1 ? "koncert" : n >= 2 && n <= 4 ? "koncerty" : "koncertów");
  const news = (await liveArticles(FD_ARTICLES)).slice(0, 3);
  // Zestaw dwóch płyt: ceny z bazy, pokazujemy tylko, gdy zestaw jest włączony i faktycznie tańszy.
  const [bundle, products] = await Promise.all([shopBundle(), shopProducts()]);
  const inSet = products.filter((p) => bundle?.slugs.includes(p.slug) && p.stock !== 0);
  const full = inSet.reduce((t, p) => t + p.price_grosze, 0);
  const set = bundle?.active && inSet.length === 2 && full > bundle.price_grosze ? { price: bundle.price_grosze, full } : null;
  const day = (x: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long" }).format(new Date(x));

  return (
    <div className={`fd fd-${variant}`}>
      <Analytics policyHref={`${LINK.shop}/polityka-prywatnosci`} gtmId={FD_GTM} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: fdJsonLd(concerts) }} />
      <Motion />
      <a className="skip" href="#fd-main">Przejdź do treści</a>
      <DonationPopup />
      <header className="fd-top">
        <div className="fd-top-in">
          <a href="#fd-main" className="fd-brand" aria-label="Fandango Polska – początek strony">
            <Image src="/img/fandango-logo-kolor.png" alt="" width={400} height={400} sizes="44px" priority className="fd-logo" />
            <span>Fandango<small>Polska</small></span>
          </a>
          <nav className="fd-nav" aria-label="Sekcje">
            {MERGED ? NAV.map(([href, label]) => <a key={href} href={href}>{label}</a>) : <>
            {news.length > 0 && <a href="#aktualnosci">Aktualności</a>}
            <a href="#kalendarz">Kalendarz</a>
            <a href="#festiwal">Festiwal</a>
            <a href="#przygoda">Hiszpańska Przygoda</a>
            <a href="#plyty">Płyty</a>
            <a href="#galeria">Galeria</a>
            <a href="#o-nas">O nas</a>
            <a href="#kontakt">Kontakt</a>
            </>}
          </nav>
          <div className="fd-top-act">
            <ThemeToggle />
            <a className="fd-btn sm" href={LINK.tickets}>Bilety</a>
            <MobileMenu tickets={LINK.tickets} />
          </div>
        </div>
      </header>

      <main id="fd-main">
        {variant === "a" ? <HeroCarousel concerts={concerts} offer={set && { price: zl(set.price), full: zl(set.full), priceShort: zl(set.price).replace(/\s*zł$/, ""), titles: inSet.map((p) => (p.slug === "mix-flamenco" ? "Flamenko Bueno" : "Los Duendes – Mezalians")), covers: inSet.map((p) => `${LINK.shop}${DISCS[p.slug].cover}`), url: `${LINK.shop}/plyty` }} /> : <TicketRail concerts={concerts} />}

        <section className="fd-strip" aria-label="Fandango w liczbach">
          <div className="fd-wrap fd-stats">
            <div data-reveal><b data-count={new Date().getFullYear() - Number(ORG_FACTS.foundingDate.slice(0, 4))}>{new Date().getFullYear() - Number(ORG_FACTS.foundingDate.slice(0, 4))}</b><span>lat działalności</span></div>
            <div data-reveal><b data-count={4}>{4}</b><span>edycje festiwalu flamenco</span></div>
            <div data-reveal><b data-count={onSale}>{onSale}</b><span>{plKoncert(onSale)} w sprzedaży{soon > 0 ? `, ${soon} ${soon === 1 ? "kolejny" : soon < 5 ? "kolejne" : "kolejnych"} wkrótce` : ""}</span></div>
            <div data-reveal><b data-count={100}>{100}</b><span>gości na Wieczorach Flamenco</span></div>
          </div>
        </section>

        {news.length > 0 && (
          <section id="aktualnosci" className="fd-sec" aria-labelledby="fd-akt-h">
            <div className="fd-wrap">
              <header className="fd-sec-h" data-reveal>
                <p className="fd-kicker">Aktualności</p>
                <h2 id="fd-akt-h">Z <em>bliska</em></h2>
              </header>
              <ul className="fd-latest" data-reveal>
                {news.map((a) => { const img = articleImage(a); return (
                  <li key={a.slug}><a href={`https://elfandango.pl/aktualnosci/${a.slug}`}>
                    <Image src={img.src} alt={img.alt} width={img.w} height={img.h} sizes="(max-width: 860px) 100vw, 380px" />
                    <small>{a.section} · {day(a.published)}</small><b>{a.title}</b>
                  </a></li>
                ); })}
              </ul>
              <p style={{ marginTop: 20 }}><a className="fd-btn ghost sm" href="https://elfandango.pl/aktualnosci">Wszystkie artykuły →</a></p>
            </div>
          </section>
        )}

        <section id="kalendarz" className="fd-sec">
          <div className="fd-wrap">
            <header className="fd-sec-h" data-reveal>
              <p className="fd-kicker">Kalendarz</p>
              <h2>Co, gdzie i <em>kiedy</em></h2>
              <p className="fd-muted">Koncerty, festiwal, warsztaty i zajęcia dla dzieci. Bilety na koncerty kupisz bez wychodzenia ze strony – przyciskiem przy wydarzeniu.</p>
            </header>
            <Calendar items={cal} now={now} />
          </div>
        </section>

        <section id="festiwal" className="fd-sec fd-fest">
          <div className="fd-wrap">
            <header className="fd-sec-h" data-reveal>
              <p className="fd-kicker">{FESTIVAL.alt} · {FESTIVAL.edition} · {FESTIVAL.dates}</p>
              <h2>{FESTIVAL.name.replace(" Miasto Krasnali", "")} <em>Miasto Krasnali</em></h2>
              <p className="fd-motto">„{FESTIVAL.motto}”</p>
            </header>
            <div className="fd-fest-intro" data-reveal>
              <div>{FESTIVAL.intro.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}<p className="fd-muted">{FESTIVAL.supporters}</p></div>
              <ul className="fd-fest-stats">
                {FESTIVAL.stats.map((s) => <li key={s.label}><b data-count={s.n}>{s.n}</b><span>{s.label}</span></li>)}
              </ul>
            </div>
            <h3 className="fd-h3" data-reveal>Zdjęcia z 4. edycji</h3>
            <Gallery shots={EDITIONS[0].gallery} />
            <h3 className="fd-h3" data-reveal>Program 4. edycji</h3>
            <FestivalProgram />
            <div className="fd-passes one" data-reveal>
              <div className="next"><span>5. edycja</span><b>2027</b><small>Program ogłosimy wkrótce – śledź nas na Facebooku i Instagramie.</small></div>
            </div>
            <h3 className="fd-h3" data-reveal>Poprzednie edycje</h3>
            <ol className="fd-ed-list sm" data-reveal>
              {EDITIONS.filter((e) => e.year < 2026).map((e) => <li key={e.slug}><EditionCard e={e} /></li>)}
            </ol>
            <p data-reveal><a className="fd-btn ghost" href={`${LINK.fd}/festiwal`}>Archiwum festiwalu 2023–2026</a></p>
          </div>
        </section>

        <section id="przygoda" className="fd-sec">
          <div className="fd-wrap">
            <header className="fd-sec-h" data-reveal>
              <p className="fd-kicker">Edukacja · {ADVENTURE.period}</p>
              <h2>Hiszpańska <em>Przygoda</em></h2>
              <p className="fd-muted">{ADVENTURE.lead}</p>
            </header>
            <div className="fd-paths">
              {ADVENTURE.paths.map((p, j) => (
                <details key={p.id} className={`fd-path p-${p.id}`} data-reveal style={{ ["--i" as string]: j }}>
                  <summary>
                    <span className="fd-path-n">0{j + 1}</span>
                    <b>{p.title}</b>
                    <small>{p.who}</small>
                    <span className="fd-plus" aria-hidden="true" />
                  </summary>
                  <p>{p.text}</p>
                  <p className="fd-muted small">{p.dates} · {PLACES[p.place].name}, {PLACES[p.place].address}</p>
                </details>
              ))}
            </div>
            <p className="fd-muted small" data-reveal>{ADVENTURE.funding} Partnerzy: {ADVENTURE.partners.join(", ")}.</p>
          </div>
        </section>

        <section id="plyty" className="fd-sec" aria-labelledby="fd-cd-h">
          <div className="fd-wrap">
            <header className="fd-sec-h" data-reveal>
              <p className="fd-kicker">Płyty CD</p>
              <h2 id="fd-cd-h">Flamenco <em>na płycie</em></h2>
              <p className="fd-muted">Posłuchaj 30-sekundowych fragmentów i zamów płytę z wysyłką do Paczkomatu lub kurierem.</p>
            </header>
            <ul className="fd-cds" data-reveal>
              {Object.values(DISCS).map((d) => (
                <li key={d.path}><a href={`${LINK.shop}/plyty/${d.path}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${LINK.shop}${d.cover}`} alt={`Okładka płyty CD – ${d.subtitle}`} width={400} height={400} loading="lazy" />
                  <small>{d.kicker}</small><b>{d.path === "flamenko-bueno" ? "Flamenko Bueno" : "Los Duendes – Mezalians"}</b><span>{d.subtitle}</span>
                </a></li>
              ))}
            </ul>
            {set ? (
              <div className="fd-cd-set" data-reveal>
                <p><b>Kup 2 płyty za {zl(set.price)}</b><span>zamiast {zl(set.full)} – oszczędzasz {zl(set.full - set.price)}, a za dostawę płacisz raz.</span></p>
                <a className="fd-btn" href={`${LINK.shop}/plyty`}>Kup zestaw →</a>
              </div>
            ) : <p data-reveal><a className="fd-btn ghost" href={`${LINK.shop}/plyty`}>Obie płyty →</a></p>}
          </div>
        </section>

        <section id="galeria" className="fd-sec">
          <div className="fd-wrap">
            <header className="fd-sec-h" data-reveal>
              <p className="fd-kicker">Galeria i wideo</p>
              <h2>Zobacz i <em>posłuchaj</em></h2>
            </header>
            <Gallery shots={SHOTS} />
            <div className="fd-videos">
              {videos.map((v) => (
                <a key={v.url} className="fd-video" href={v.url} target="_blank" rel="noreferrer" data-reveal>
                  <span className="fd-video-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.img} alt="" loading="lazy" />
                    <span className="fd-play">{ico.play}</span>
                  </span>
                  <b>{v.title}</b><small>{v.who} · YouTube ↗</small>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="o-nas" className="fd-sec">
          <div className="fd-wrap fd-about">
            <div data-reveal>
              <p className="fd-kicker">O nas</p>
              <h2>Fandango <em>Polska</em></h2>
              <p className="fd-lead">{ORG_FACTS.mission}</p>
              <p className="fd-muted">Działamy we Wrocławiu od 2021 roku: organizujemy Festiwal Flamenco Miasto Krasnali, comiesięczne Wieczory Flamenco, projekty edukacyjne i koncerty artystów z całego świata.</p>
              {kasia && (
                <a className="fd-person-card" href={`${LINK.shop}/autor/${kasia.slug}`}>
                  {kasia.image && <Image src={kasia.image.src} alt={kasia.image.alt} width={kasia.image.w} height={kasia.image.h} sizes="96px" />}
                  <span><b>{kasia.name}</b><small>prezes Fandango Polska, dyrektorka zarządzająca festiwalu</small></span>
                </a>
              )}
            </div>
            <ol className="fd-history" aria-label="Historia">
              {HISTORY.map((h) => (
                <li key={h.year} data-reveal><b>{h.year}</b><div><h4>{h.title}</h4><p>{h.text}</p></div></li>
              ))}
            </ol>
          </div>
          <div className="fd-wrap">
            <h3 className="fd-h3" data-reveal>Partnerzy i patroni</h3>
            <ul className="fd-partners" data-reveal>
              {FD_PARTNERS.map((p) => <li key={p.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.logo ? <span className="logo"><img src={p.logo} alt={p.name} width={p.w} height={p.h} loading="lazy" decoding="async" /></span> : <b>{p.name}</b>}
                <small>{p.kind}</small></li>)}
            </ul>
          </div>
        </section>

        <section id="wesprzyj" className="fd-sec" aria-labelledby="fd-sup-h">
          <div className="fd-wrap">
            <div className="fd-support" data-reveal>
              <div>
                <h2 id="fd-sup-h">Wesprzyj <em>nas</em></h2>
                <p>Przekaż darowiznę na koncerty, festiwal i warsztaty flamenco. Możesz też oddać nam 1,5% podatku.</p>
              </div>
              <div className="fd-row">
                <DonationDialog />
                <Link className="fd-btn ghost" href="/wesprzyj">Inne sposoby</Link>
              </div>
            </div>
          </div>
        </section>

        <section id="newsletter" className="fd-sec fd-news" aria-labelledby="fd-news-h">
          <div className="fd-wrap fd-news-in" data-reveal>
            <div>
              <p className="fd-kicker">Newsletter</p>
              <h2 id="fd-news-h">Bądź <em>pierwszy</em></h2>
              <p className="fd-muted">Przedsprzedaże, program festiwalu i nowe koncerty – zanim ogłosimy je wszędzie. Piszemy rzadko, tylko gdy jest o czym.</p>
            </div>
            <NewsletterForm policy={`${LINK.shop}/polityka-prywatnosci`} />
          </div>
        </section>

        <section id="kontakt" className="fd-sec fd-contact">
          <div className="fd-wrap fd-contact-in" data-reveal>
            <div>
              <p className="fd-kicker">Kontakt</p>
              <h2>Napisz <em>do nas</em></h2>
              <p className="fd-muted">Festiwal, współpraca, warsztaty, bilety kolekcjonerskie bez opłat serwisowych.</p>
              <a className="fd-mail" href={`mailto:${FD_EMAIL}`}>{FD_EMAIL}</a>
              <p className="fd-muted small">Bilety i zamówienia: <a href="mailto:bilety@elfandango.pl">bilety@elfandango.pl</a></p>
            </div>
            <div>
              <p><b>Fandango Polska</b><br />{CONTACT.street}<br />{CONTACT.postalCode} {CONTACT.city}</p>
              <p className="fd-muted small">Do korespondencji: {mailingAddress}</p>
              <p className="fd-muted small">KRS {ORG_FACTS.krs} · NIP 8992899337 · REGON 389005579</p>
              <div className="fd-social">
                <a href={ORG_SAME_AS[0]} target="_blank" rel="noreferrer me" aria-label="Facebook – Fandango Polska">{ico.fb}</a>
                <a href={ORG_SAME_AS[1]} target="_blank" rel="noreferrer me" aria-label="Instagram – fandango_polska">{ico.ig}</a>
              </div>
            </div>
            {next && (
              <a className="fd-next" href={next.url}>
                <small>Najbliższy koncert</small>
                <b>{next.artist}</b>
                <span>{next.dateLong} · {next.city}</span>
                <span className="fd-btn sm">{next.cta} →</span>
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="fd-foot">
        <div className="fd-wrap fd-foot-in">
          <span>© {new Date().getFullYear()} Fandango Polska</span>
          <nav aria-label="Dokumenty">
            <Link href="/wesprzyj">Wesprzyj nas</Link>
            <a href="/statut-fandango-polska.pdf">Statut (PDF)</a>
            <a href={`${LINK.shop}/regulamin`}>Regulamin sprzedaży</a>
            <a href={`${LINK.shop}/polityka-prywatnosci`}>Polityka prywatności</a>
            <ConsentLink />
            {!MERGED && <a href={LINK.tickets}>bilety.elfandango.pl</a>}
          </nav>
        </div>
      </footer>
    </div>
  );
}
