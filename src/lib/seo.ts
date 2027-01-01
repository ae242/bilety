import { SHOP_DOMAIN } from "@/lib/domain";
import { articleUrl } from "./news";
import { CONTACT } from "@/lib/contact";
import { DEFAULT_AUTHOR, ORG_FACTS, ORG_SAME_AS, PEOPLE, type Person } from "@/lib/org";
import "server-only";
import type { EventFull } from "./data";
import { ALBUMS, ARTIST, BIO, EN_SUMMARY, MUSIC, VENUES } from "./content";
import { env } from "./env";
import { TZ } from "./format";

export const site = () => env.siteUrl();
const id = (frag: string) => `${site()}/#${frag}`;

/** ISO 8601 z polską strefą czasową (+01:00 / +02:00), jak lubi Google. */
export function warsawIso(iso: string): string {
  const d = new Date(iso);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(d).map((p) => [p.type, p.value]));
  const local = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  const off = Math.round((local - d.getTime()) / 60000);
  const sign = off >= 0 ? "+" : "-", a = Math.abs(off);
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}

export const IMAGES = ["/img/jesse-cook-1x1.jpg", "/img/jesse-cook-4x3.jpg", "/img/jesse-cook-16x9.jpg"];

export function organization() {
  const org = env.organizer();
  return {
    "@type": "Organization",
    "@id": id("organizer"),
    name: org.name,
    url: site(),
    logo: { "@type": "ImageObject", url: `${site()}/icon.png`, width: 512, height: 512 },
    email: CONTACT.email,
    address: { "@type": "PostalAddress", streetAddress: CONTACT.street, postalCode: CONTACT.postalCode, addressLocality: CONTACT.city, addressCountry: CONTACT.country },
    contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: CONTACT.email, availableLanguage: ["pl", "en"], areaServed: "PL" },
    ...(/NIP\s*(\d{10})/.test(org.details) ? { taxID: org.details.match(/NIP\s*(\d{10})/)![1] } : {}),
    identifier: [...org.details.matchAll(/(KRS|REGON)\s*(\d+)/g)].map((m) => ({ "@type": "PropertyValue", propertyID: m[1], value: m[2] })),
    alternateName: ["Fandango Polska", "El Fandango"],
    description: ORG_FACTS.mission,
    foundingDate: ORG_FACTS.foundingDate,
    foundingLocation: { "@type": "Place", name: "Wrocław" },
    sameAs: ORG_SAME_AS,
    founder: { "@id": `${site()}/autor/katarzyna-krzysztyniak#person` },
    member: [{ "@id": `${site()}/autor/katarzyna-krzysztyniak#person` }],
    knowsAbout: ["flamenco", "koncerty", "muzyka gitarowa", "kultura hiszpańska"],
    areaServed: "PL",
  };
}

/** Osoba (autor / członek zespołu). Strona autora istnieje tylko dla osób z biogramem. */
export function person(p: Person) {
  const url = p.bio.length ? `${site()}/autor/${p.slug}` : `${site()}/o-nas`;
  return {
    "@type": "Person",
    "@id": `${site()}/autor/${p.slug}#person`,
    name: p.name,
    url,
    jobTitle: p.jobTitle,
    description: p.short,
    ...(p.member === false ? {} : { worksFor: { "@id": id("organizer") } }),
    knowsAbout: p.knowsAbout,
    ...(p.email ? { email: p.email } : {}),
    ...(p.image ? { image: { "@type": "ImageObject", url: `${site()}${p.image.src}`, width: p.image.w, height: p.image.h, caption: p.image.alt } } : {}),
    ...(p.alumniOf ? { alumniOf: p.alumniOf.map((name) => ({ "@type": "CollegeOrUniversity", name })) } : {}),
    ...(p.roles ? { affiliation: p.roles.map((r) => ({ "@type": "Organization", name: r.org })) } : {}),
    homeLocation: { "@type": "Place", name: "Wrocław" },
  };
}

export function website() {
  return { "@type": "WebSite", "@id": id("website"), url: site(), name: "Jesse Cook w Polsce 2027 – oficjalna sprzedaż biletów", inLanguage: "pl-PL", publisher: { "@id": id("organizer") }, about: { "@id": id("jesse-cook") } };
}

/** Artysta: osoba + „zespół” wykonawczy z dyskografią (MusicGroup ma pole album, Person nie). */
export function artist() {
  return [
    {
      "@type": "Person",
      "@id": id("jesse-cook-person"),
      name: ARTIST.name,
      alternateName: ARTIST.fullName,
      birthDate: ARTIST.birthDate,
      birthPlace: { "@type": "Place", name: ARTIST.birthPlace },
      nationality: { "@type": "Country", name: "Kanada" },
      jobTitle: "gitarzysta, kompozytor, producent muzyczny",
      knowsAbout: MUSIC.keywords,
      award: ["Juno Award 2001 – Instrumental Album of the Year („Free Fall”)", "Acoustic Guitar Player's Choice Award 2009 – srebro, flamenco", "Gemini Award", "Canadian Smooth Jazz Awards – Guitarist of the Year (3×)"],
      description: BIO[0],
      image: `${site()}${IMAGES[0]}`,
      url: ARTIST.official,
      sameAs: ARTIST.sameAs,
    },
    {
      "@type": "MusicGroup",
      "@id": id("jesse-cook"),
      name: ARTIST.name,
      description: ARTIST.short,
      genre: ARTIST.genres,
      image: `${site()}${IMAGES[0]}`,
      url: ARTIST.official,
      sameAs: ARTIST.sameAs,
      foundingLocation: { "@type": "Place", name: ARTIST.origin },
      member: { "@id": id("jesse-cook-person") },
      album: ALBUMS.map((a) => ({ "@type": "MusicAlbum", name: a.title, datePublished: String(a.year), byArtist: { "@id": id("jesse-cook") } })),
    },
  ];
}

type Avail = { total: number; free: number; byCat: Record<string, { total: number; free: number }> };
const availUrl = (free: number, total: number, open: boolean) =>
  !open ? "https://schema.org/PreSale" : free === 0 ? "https://schema.org/SoldOut" : free / Math.max(1, total) < 0.1 ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock";

export function musicEvent(e: EventFull, a: Avail) {
  const url = `${site()}/${e.slug}`;
  const v = VENUES[e.venue.slug];
  const prices = e.categories.map((c) => c.price_grosze / 100);
  const validFrom = e.sales_from ? warsawIso(e.sales_from) : warsawIso(e.sales_start ? `${e.sales_start}T00:00:00Z` : new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const priceUntil = e.price_change_at ? { priceValidUntil: warsawIso(e.price_change_at).slice(0, 10) } : {};
  const birthday = warsawIso(e.starts_at).slice(5, 10) === ARTIST.birthDate.slice(5, 10);
  return {
    "@type": "MusicEvent",
    "@id": `${url}#event`,
    name: `Jesse Cook – koncert ${e.venue.city === "Wrocław" ? "we Wrocławiu" : "w Warszawie"} 2027`,
    description: `${ARTIST.short} Miejsce: ${e.venue.name} (${e.venue.hall}), ${e.venue.city}.${birthday ? " Koncert w dniu urodzin artysty." : ""} Oficjalna sprzedaż biletów z wyborem miejsca na planie sali.`,
    url,
    image: IMAGES.map((i) => `${site()}${i}`),
    startDate: warsawIso(e.starts_at),
    // Szacowany koniec (ok. 2 godziny) – zaktualizować, gdy znany będzie dokładny czas trwania koncertu.
    endDate: warsawIso(new Date(new Date(e.starts_at).getTime() + 2 * 3600000).toISOString()),
    ...(e.doors_at ? { doorTime: warsawIso(e.doors_at) } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    inLanguage: "pl",
    isAccessibleForFree: false,
    location: {
      "@type": "MusicVenue",
      name: `${e.venue.name} – ${e.venue.hall}`,
      ...(v ? { url: v.url, description: v.about } : {}),
      address: { "@type": "PostalAddress", streetAddress: e.venue.street, postalCode: e.venue.postal_code, addressLocality: e.venue.city, addressCountry: "PL" },
    },
    performer: { "@id": id("jesse-cook") },
    organizer: { "@id": id("organizer") },
    // Ceny ukryte („sprzedaż wkrótce”): sama oferta bez kwot – link do strony i informacja o przedsprzedaży.
    offers: !e.show_prices ? { "@type": "Offer", url, availability: availUrl(a.free, a.total, e.sales_open), ...(e.sales_start || e.sales_from ? { validFrom } : {}), category: "primary" } : {
      "@type": "AggregateOffer",
      url,
      priceCurrency: "PLN",
      lowPrice: Math.min(...prices).toFixed(2),
      highPrice: Math.max(...prices).toFixed(2),
      offerCount: a.free,
      availability: availUrl(a.free, a.total, e.sales_open),
      validFrom,
      offers: e.categories.map((c) => {
        const k = a.byCat[c.code] ?? { total: 0, free: 0 };
        return { "@type": "Offer", name: `Bilet – ${c.name}`, url, price: (c.price_grosze / 100).toFixed(2), priceCurrency: "PLN", availability: availUrl(k.free, k.total, e.sales_open), validFrom, ...priceUntil, category: "primary" };
      }),
    },
  };
}

export function breadcrumbs(items: { name: string; url: string }[]) {
  return { "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })) };
}

export function faqPage(faq: { q: string; a: string }[]) {
  return { "@type": "FAQPage", "@id": id("faq"), mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
}

/** Wspólny opis wydarzeń dla FAQ, metadanych i llms.txt. */
export function concertsSentence(events: EventFull[]): string {
  return events.map((e) => {
    const d = new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(e.starts_at));
    const t = new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(e.starts_at));
    return `${e.venue.city} – ${d}, godz. ${t}, ${e.venue.name} (${e.venue.hall}), ${e.venue.street}`;
  }).join("; ");
}

export function priceRange(e: EventFull): string {
  if (!e.show_prices) return "– ceny ogłosimy wraz ze startem sprzedaży";
  const p = e.categories.map((c) => c.price_grosze / 100);
  return `od ${Math.min(...p)} do ${Math.max(...p)} zł`;
}

/** Czy na stronie obowiązuje tryb „sprzedaż wkrótce” (zamknięta sprzedaż albo ukryte ceny). */
export const presale = (events: EventFull[]) => events.some((e) => !e.sales_open || !e.show_prices);

export function faq(events: EventFull[]): { q: string; a: string }[] {
  const wro = events.find((e) => e.venue.city === "Wrocław");
  const support = process.env.SUPPORT_EMAIL;
  return [
    { q: "Kiedy i gdzie Jesse Cook zagra w Polsce w 2027 roku?", a: `Jesse Cook da w 2027 roku dwa koncerty w Polsce: ${concertsSentence(events)}. ${presale(events) ? "Sprzedaż biletów ruszy wkrótce na ${SHOP_DOMAIN}." : "Bilety są dostępne online na ${SHOP_DOMAIN}."}` },
    events.every((e) => e.show_prices)
      ? { q: "Ile kosztują bilety na koncert Jessego Cooka?", a: events.map((e) => `${e.venue.city}: ${priceRange(e)} (${e.categories.map((c) => `${c.name} ${c.price_grosze / 100} zł`).join(", ")})`).join(". ") + ". Cena zależy od strefy na sali, widocznej w kolorach na planie." }
      : { q: "Kiedy ruszy sprzedaż biletów i ile będą kosztować?", a: `Sprzedaż biletów ruszy wkrótce – wyłącznie online na ${SHOP_DOMAIN}, z wyborem miejsca na planie sali. Ceny ogłosimy razem ze startem sprzedaży; będą zależeć od strefy na sali.` },
    { q: "Czy mogę sam wybrać miejsce na sali?", a: "Tak. Na stronie koncertu wybierasz konkretne miejsca na interaktywnym planie sali (także na telefonie). Wybrane miejsca rezerwujemy dla Ciebie na 10 minut, abyś spokojnie uzupełnił dane i zapłacił." },
    { q: "W jakiej formie dostanę bilet?", a: "Po opłaceniu zamówienia bilety w PDF z indywidualnym kodem QR przychodzą e-mailem. Możesz je wydrukować albo pokazać na telefonie przy wejściu. Każdy kod wpuszcza jedną osobę i działa jeden raz." },
    { q: "Jakie są formy płatności?", a: "Płatność online przez bezpiecznego operatora płatności: BLIK, szybki przelew, karta płatnicza, Apple Pay i Google Pay." },
    { q: "Jaką muzykę gra Jesse Cook?", a: `${MUSIC.paragraphs[0]} ${MUSIC.paragraphs[1]}` },
    ...(wro ? [{ q: "Czy koncert we Wrocławiu odbędzie się w urodziny Jessego Cooka?", a: "Tak – Jesse Cook urodził się 28 listopada 1964 roku, więc koncert w Narodowym Forum Muzyki 28 listopada 2027 przypada dokładnie w dniu jego urodzin." }] : []),
    { q: "Czy są bilety grupowe lub dla firm?", a: `Tak, przygotowujemy oferty dla grup, szkół i firm.${support ? ` Napisz do organizatora: ${support}.` : " Skontaktuj się z organizatorem."}` },
    { q: "O której otwierane są drzwi?", a: events.map((e) => `${e.venue.city}: ${e.doors_at ? `drzwi od ${new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(e.doors_at))}` : "godzinę przed koncertem"}`).join(", ") + ". Zalecamy przyjście wcześniej, aby spokojnie zająć miejsca." },
  ];
}

export function jsonLdScript(graph: unknown[]) {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

export { EN_SUMMARY };

export const LOGO = "/icon.png";

/** Kadry 4:3 i 1:1 zdjęcia głównego artykułu (Google Discover zaleca kilka proporcji, min. 1200 px). */
function heroCrops(src: string): { src: string; w: number; h: number }[] {
  const m = src.match(/^(\/img\/artykuly\/h-.+)-16x9\.jpg$/);
  return m ? [{ src: `${m[1]}-4x3.jpg`, w: 1440, h: 1080 }, { src: `${m[1]}-1x1.jpg`, w: 1200, h: 1200 }] : [];
}

export function newsArticle(a: import("./news").Article, modified?: string) {
  const url = articleUrl(a, site());
  return {
    "@type": "NewsArticle",
    "@id": `${url}#article`,
    mainEntityOfPage: url,
    headline: a.title.length <= 110 ? a.title : (a.seoTitle ?? a.title).slice(0, 110),
    description: a.lead,
    datePublished: a.published,
    dateModified: modified ?? a.updated ?? a.published,
    inLanguage: "pl-PL",
    articleSection: a.section,
    keywords: a.keywords.join(", "),
    image: a.image ? [
      ...heroCrops(a.image.src).map((c) => ({ "@type": "ImageObject", url: `${site()}${c.src}`, width: c.w, height: c.h, caption: a.image!.alt })),
      ...[a.image, ...a.body.flatMap((b) => ("img" in b ? [b.img] : []))].map((im) => ({ "@type": "ImageObject", url: `${site()}${im.src}`, width: im.w, height: im.h, caption: im.alt })),
    ] : IMAGES.map((i) => `${site()}${i}`),
    author: (() => { const p = PEOPLE[a.author ?? DEFAULT_AUTHOR]; if (!p) return { "@id": id("organizer") }; return { "@type": "Person", "@id": `${site()}/autor/${p.slug}#person`, name: p.name, url: `${site()}/autor/${p.slug}`, jobTitle: p.jobTitle }; })(),
    publisher: { "@type": "Organization", "@id": id("organizer"), name: env.organizer().name, logo: { "@type": "ImageObject", url: `${site()}${LOGO}`, width: 512, height: 512 } },
    about: [...(a.artist === "restecki" ? [{ "@id": `${site()}/${a.event}#performer` }] : a.keywords.includes("Jesse Cook") ? [{ "@id": id("jesse-cook") }] : []), ...(a.event ? [{ "@id": `${site()}/${a.event}#event` }] : [])],
    ...(a.city ? { contentLocation: { "@type": "Place", name: a.city, address: { "@type": "PostalAddress", addressLocality: a.city, addressCountry: "PL" } } } : {}),
  };
}

/** MusicEvent dla koncertów spoza cyklu Jesse Cook (bilety nienumerowane, jedna cena). */
export function otherMusicEvent(e: EventFull, c: import("./concerts").ConcertContent, a: { total: number; free: number }) {
  const url = `${site()}/${e.slug}`;
  const perfId = `${url}#performer`;
  const cat = e.categories[0];
  const ended = !!e.sales_end && Date.now() >= new Date(e.sales_end).getTime();
  const availability = ended ? "https://schema.org/SoldOut" : availUrl(a.free, a.total, e.sales_open);
  return [
    {
      "@type": "Person",
      "@id": perfId,
      name: c.artist.replace(/[„”]/g, '"'),
      alternateName: c.artistShort,
      jobTitle: "gitarzysta fingerstyle, multiinstrumentalista, kompozytor",
      description: c.bio[0],
      image: `${site()}${c.square}`,
      knowsAbout: c.genres,
      ...(c.sameAs.length ? { sameAs: c.sameAs } : {}),
    },
    {
      "@type": "MusicEvent",
      "@id": `${url}#event`,
      name: `${c.artist} – ${c.program}`,
      description: c.lead,
      url,
      image: [c.square, c.hero.src, c.og.src].map((i) => `${site()}${i}`),
      startDate: warsawIso(e.starts_at),
      endDate: warsawIso(new Date(new Date(e.starts_at).getTime() + 2 * 3600000).toISOString()),
      ...(e.doors_at ? { doorTime: warsawIso(e.doors_at) } : {}),
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      inLanguage: "pl",
      isAccessibleForFree: false,
      location: {
        "@type": "MusicVenue",
        name: e.venue.name,
        description: c.venue.about,
        ...(c.venue.url ? { url: c.venue.url } : {}),
        address: { "@type": "PostalAddress", streetAddress: e.venue.street, ...(e.venue.postal_code ? { postalCode: e.venue.postal_code } : {}), addressLocality: e.venue.city, addressCountry: "PL" },
      },
      performer: { "@id": perfId },
      organizer: { "@id": id("organizer") },
      offers: {
        "@type": "Offer",
        name: cat?.name ?? "Bilet wstępu",
        url,
        ...(e.show_prices && cat ? { price: (cat.price_grosze / 100).toFixed(2), priceCurrency: "PLN" } : {}),
        availability,
        // validFrom zawsze obecne (Google zgłasza brak): początek sprzedaży, plan sprzedaży albo dziś
        validFrom: e.sales_from ? warsawIso(e.sales_from) : warsawIso(`${e.sales_start ?? new Date().toISOString().slice(0, 10)}T00:00:00Z`),
        ...(e.price_change_at ? { priceValidUntil: warsawIso(e.price_change_at).slice(0, 10) } : {}),
        ...(e.sales_end ? { validThrough: warsawIso(e.sales_end) } : {}),
        category: "primary",
      },
    },
  ];
}
