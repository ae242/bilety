import { TICKETS_HOME, ticketsAnchor } from "@/lib/domain";
import { shippingMethods } from "@/lib/shop";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import SeatPicker from "@/components/SeatPicker";
import ConcertPage from "@/components/ConcertPage";
import GaPicker from "@/components/GaPicker";
import { CONCERTS } from "@/lib/concerts";
import { availability, getEvent, getEvents, JESSE, priceChange, salesEnded, soonLabel, whenPl } from "@/lib/data";
import { ARTIST, VENUES } from "@/lib/content";
import { artist, breadcrumbs, faq, faqPage, jsonLdScript, musicEvent, organization, otherMusicEvent, priceRange, site, website } from "@/lib/seo";
import { dateLong, TZ, time, zl } from "@/lib/format";

export const revalidate = 60;

const city = (c: string) => (c === "Wrocław" ? "we Wrocławiu" : c === "Warszawa" ? "w Warszawie" : `– ${c}`);
const short = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "numeric", year: "numeric" }).format(new Date(iso));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  if (!e) return {};
  const c = e.series !== JESSE ? CONCERTS[e.slug] : undefined;
  if (e.series !== JESSE && !c) return { title: e.title, robots: { index: false, follow: false } };
  if (c) {
    const cat = e.categories[0];
    const t = `${c.artist} – ${c.program} | ${e.venue.city} ${short(e.starts_at)} – bilety`;
    const d = `${c.tagline}. ${c.artistShort} – gitara akustyczna, gitara harfowa i handpan – ${short(e.starts_at)}, godz. ${time(e.starts_at)}, ${e.venue.name}, ${e.venue.city}. ${e.show_prices && cat ? `Bilety nienumerowane ${(cat.price_grosze / 100).toFixed(0)} zł w przedsprzedaży.` : "Bilety nienumerowane."}`;
    return {
      title: { absolute: t }, description: d, alternates: { canonical: `/${e.slug}` },
      openGraph: { type: "website", locale: "pl_PL", title: t, description: d, url: `/${e.slug}`, images: [{ url: c.og.src, width: c.og.w, height: c.og.h, alt: c.og.alt }] },
      twitter: { card: "summary_large_image", title: t, description: d, images: [c.og.src] },
    };
  }
  const title = `Jesse Cook ${city(e.venue.city)} ${short(e.starts_at)} – bilety | ${e.venue.name}`;
  const description = `Koncert Jessego Cooka ${city(e.venue.city)}: ${short(e.starts_at)}, godz. ${time(e.starts_at)}, ${e.venue.name}. ${!e.sales_open || !e.show_prices ? "Sprzedaż biletów ruszy wkrótce – " : `Bilety ${priceRange(e)}, `}wybór miejsca na planie sali, e-bilet QR.`;
  return {
    title: { absolute: title }, description, alternates: { canonical: `/${e.slug}` },
    openGraph: { type: "website", locale: "pl_PL", title, description, url: `/${e.slug}`, images: [{ url: "/img/jesse-cook-16x9.jpg", width: 1920, height: 1080, alt: "Jesse Cook z gitarą flamenco" }] },
    twitter: { card: "summary_large_image", title, description, images: ["/img/jesse-cook-16x9.jpg"] },
  };
}

export async function generateStaticParams() {
  try { return (await getEvents(null)).map((e) => ({ slug: e.slug })); } catch { return []; }
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = await getEvent((await params).slug);
  if (!e) notFound();
  if (e.series !== JESSE) {
    const c = CONCERTS[e.slug];
    if (!c) return <PlainEvent e={e} />;
    const avail = await availability(e.slug);
    const graph = [
      organization(), website(), ...otherMusicEvent(e, c, avail),
      breadcrumbs([{ name: "Strona główna", url: `${site()}/` }, { name: `${c.artistShort} – ${c.program}`, url: `${site()}/${e.slug}` }]),
      faqPage(c.faq),
    ];
    const gaShip = e.collector_enabled ? (await shippingMethods()).map((x) => ({ code: x.code, name: x.name, price_grosze: x.price_grosze })) : [];
    return <ConcertPage e={e} c={c} jsonLd={jsonLdScript(graph)} shipping={gaShip} />;
  }
  const [all, avail, shipAll] = await Promise.all([getEvents(), availability(e.slug), e.collector_enabled ? shippingMethods() : Promise.resolve([])]);
  const ship = shipAll.map((x) => ({ code: x.code, name: x.name, price_grosze: x.price_grosze }));
  const pc = priceChange(e);
  const soonTitle = soonLabel(e) === "Sprzedaż wkrótce" ? undefined : soonLabel(e);
  const v = VENUES[e.venue.slug];
  const birthday = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, month: "2-digit", day: "2-digit" }).format(new Date(e.starts_at)) === ARTIST.birthDate.slice(5);
  const qa = faq(all).filter((f) => !f.q.startsWith("Jaką muzykę"));
  const graph = [
    organization(), website(), ...artist(), musicEvent(e, avail),
    breadcrumbs([{ name: "Jesse Cook w Polsce 2027", url: `${site()}${TICKETS_HOME}` }, { name: `Koncert ${city(e.venue.city)}`, url: `${site()}/${e.slug}` }]),
    faqPage(qa),
  ];

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <section className="ehero">
        <div className="ehero-in">
          <div className="ehero-txt">
            <nav className="crumbs" aria-label="Ścieżka"><Link href={TICKETS_HOME}>Jesse Cook w Polsce</Link> <span aria-hidden="true">/</span> <span>{e.venue.city}</span></nav>
            <h1>Jesse Cook <span>{city(e.venue.city)}</span></h1>
            <p className="ehero-date">{dateLong(e.starts_at)} · godz. {time(e.starts_at)}{e.doors_at ? ` · wejście od ${time(e.doors_at)}` : ""}</p>
            <p className="ehero-venue">{e.venue.name}, {e.venue.hall} · {e.venue.street}, {e.venue.city}</p>
            <div className="chips">
              {e.sales_open && e.show_prices ? <><span>Bilety {priceRange(e)}</span><span>{avail.free} wolnych miejsc</span></> : <span className="gold">{soonTitle ?? "Sprzedaż biletów ruszy wkrótce"}</span>}
              {birthday && <span className="gold">W dniu urodzin artysty</span>}
            </div>
          </div>
          <div className="ehero-img"><Image src="/img/jesse-cook-1x1.jpg" alt="Jesse Cook z gitarą" width={1080} height={1080} priority sizes="(max-width: 900px) 60vw, 380px" /></div>
        </div>
      </section>

      <div className="wrap" id="wybor-miejsc">
        <h2 className="pick-h">{e.sales_open ? "Wybierz miejsca na planie sali" : "Plan sali"}</h2>
        {!e.sales_open && <p className="soon-note" style={{ marginTop: 0 }}>{soonTitle ?? "Sprzedaż biletów ruszy wkrótce"} – wtedy wybierzesz tu miejsca.{e.show_prices ? "" : " Ceny ogłosimy razem ze startem sprzedaży."}</p>}
        <SeatPicker slug={e.slug} title={e.title} maxPerOrder={e.max_per_order} levels={e.venue.layout.levels} seatRadius={e.venue.layout.seatRadius} categories={e.categories} salesOpen={e.sales_open} showPrices={e.show_prices} soonTitle={soonTitle} reducedEnabled={e.reduced_enabled} reducedInfo={e.reduced_info} shipping={e.collector_enabled ? ship : []} />
        {pc && <p className="note" style={{ marginTop: 12 }}>Ceny obowiązują do {whenPl(pc.at)}. Od tego momentu: {pc.cats.map((c) => `${c.name} – ${zl(c.to)}`).join(", ")}.</p>}
      </div>

      <section className="sec">
        <div className="wrap about">
          <div className="about-txt">
            <p className="eyebrow">Miejsce koncertu</p>
            <h2 className="sec-h">{e.venue.name}</h2>
            {v && <p className="lead">{v.about}</p>}
            {v && <p>{v.access} <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.mapsQuery)}`} target="_blank" rel="noreferrer" aria-label={`Zobacz na mapie: ${e.venue.name} (otwiera Google Maps)`}>Zobacz na mapie ↗</a></p>}
            <h3 style={{ marginTop: 28 }}>O artyście</h3>
            <p>{ARTIST.short} <Link href={ticketsAnchor("o-artyscie")}>Więcej o Jessem Cooku →</Link></p>
          </div>
          <div className="faq about-card" style={{ padding: 20 }}>
            <h3>Pytania o bilety</h3>
            {qa.slice(1, 6).map((f, i) => <details key={i}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
        </div>
      </section>
    </main>
  );
}

/** Wydarzenie bez opisu w CONCERTS (np. testowe) – prosta strona zakupu, poza indeksem i listami. */
function PlainEvent({ e }: { e: Awaited<ReturnType<typeof getEvent>> & object }) {
  const cat = e.categories[0];
  return (
    <main className="cp">
      <section className="sec">
        <div className="wrap" style={{ maxWidth: 640 }}>
          <h1>{e.title}</h1>
          <p>{dateLong(e.starts_at)} · godz. {time(e.starts_at)}</p>
          <p className="muted">{e.venue.name}{e.venue.city ? `, ${e.venue.city}` : ""}</p>
          {cat && <GaPicker
            slug={e.slug} title={e.title} maxPerOrder={e.max_per_order} category={cat} salesOpen={e.sales_open} salesEnded={salesEnded(e)} showPrices={e.show_prices}
            soonNote={e.show_prices ? `Cena: ${zl(cat.price_grosze)}.` : ""}
            soonTitle={soonLabel(e)}
            reduced={e.reduced_enabled && cat.reduced_price_grosze != null ? { price: cat.reduced_price_grosze, info: e.reduced_info } : undefined}
          />}
        </div>
      </section>
    </main>
  );
}
