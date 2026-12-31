import { CONTACT } from "./contact";
/** Treści strony elfandango.pl (wizytówka Fandango Polska, festiwal, edukacja). Koncerty z biletami pochodzą z bazy. */

import { MERGED } from "./domain";

export const FD_SITE = "https://elfandango.pl";
export const BILETY = MERGED ? FD_SITE : "https://bilety.elfandango.pl";
/** Prefiksy linków: po połączeniu domen adresy są względne (działają też na podglądzie). */
export const LINK = { fd: MERGED ? "" : FD_SITE, shop: MERGED ? "" : BILETY, tickets: MERGED ? "/bilety" : BILETY };
export const FD_EMAIL = "biuro@elfandango.pl";
/** Kontener Google Tag Manager strony elfandango.pl (GA4 skonfigurowane w GTM). */
// po połączeniu domen cała witryna używa jednego kontenera (tego ze sprzedaży, z e-commerce)
export const FD_GTM = MERGED ? "GTM-PCP98LZS" : "GTM-KRCJ4Q3L";

export type Place = { id: string; name: string; address: string; maps: string };
const maps = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export const PLACES: Record<string, Place> = {
  klasztor: { id: "klasztor", name: "Sala Witrażowa Starego Klasztoru", address: "ul. Purkyniego 1, Wrocław", maps: maps("Stary Klasztor, Purkyniego 1, Wrocław") },
  rosa: { id: "rosa", name: "Szkoła Tańca La Rosa Negra", address: "Galeria Wnętrz Domar, ul. Braniborska 14, poziom -1, Wrocław", maps: maps("Galeria Wnętrz Domar, Braniborska 14, Wrocław") },
  ksiegarnia: { id: "ksiegarnia", name: "Księgarnia Hiszpańska", address: "ul. Uniwersytecka 19/20, Wrocław", maps: maps("Księgarnia Hiszpańska, Uniwersytecka 19/20, Wrocław") },
  habana: { id: "habana", name: "Restauracja La Habana", address: "ul. 8 Maja 86/1B, Wrocław", maps: maps("La Habana, 8 Maja 86, Wrocław") },
  zamek: { id: "zamek", name: "Ośrodek Postaw Twórczych Zamek", address: "pl. Świętojański 1, Wrocław", maps: maps("OPT Zamek, plac Świętojański 1, Wrocław") },
  przedmiescie: { id: "przedmiescie", name: "Centrum na Przedmieściu", address: "ul. Prądzyńskiego 39a, Wrocław", maps: maps("Centrum na Przedmieściu, Prądzyńskiego 39a, Wrocław") },
};

export type Artist = { name: string; role: string; bio: string };

export const ARTISTS: Record<string, Artist> = {
  quepassa: {
    name: "Que Passa",
    role: "flamenco fusion · Kraków",
    bio: "Jeden z pionierów flamenco fusion w Polsce, założony w Krakowie w 1996 roku przez gitarzystę i kompozytora Jarosława Dzienia. Flamenco spotyka tu jazzową improwizację, tango, puls muzyki latynoskiej i world music. Na festiwalu w kwartecie: Jarosław Dzień (gitara nylonowa, śpiew), Marcin Hilarowicz (gitara, cajón), Jakub Mietła (akordeon) i Mirosław Hady (cajón, perkusjonalia).",
  },
  laura: {
    name: "Laura de los Ángeles",
    role: "fortepian flamenco · Sewilla",
    bio: "Pianistka z Sewilli, jedna z nielicznych artystek, dla których fortepian jest głównym instrumentem flamenco. Jej debiutancki album „El Callejón del Agua” był nominowany do hiszpańskich Premios de la Música. Występowała m.in. na Bienal de Flamenco w Sewilli. We Wrocławiu z Manuelem Lópezem (wiolonczela, cajón).",
  },
  lucia: {
    name: "Lucía Mantovani",
    role: "taniec (baile) · Sewilla",
    bio: "Argentyńska tancerka flamenco o włoskich korzeniach, mieszkająca w Sewilli. Kształciła się w Mendozie, Buenos Aires i Hiszpanii, występowała w tablaos i na festiwalach w Hiszpanii, Ameryce Łacińskiej i Wielkiej Brytanii.",
  },
  borja: {
    name: "Borja Soto",
    role: "śpiew (cante) · Sewilla / Wrocław",
    bio: "Cantaor z Sewilli, od 2013 roku mieszka i koncertuje w Polsce. Występował m.in. podczas Europejskiej Stolicy Kultury Wrocław 2016, Duende Festival i Ethno Jazz Festival. Założyciel zespołu Los Duendes.",
  },
  sierra: {
    name: "José Ismael Sierra",
    role: "gitara (toque) · Sewilla",
    bio: "Gitarzysta flamenco związany z Sewillą od 2008 roku, specjalista od akompaniamentu do śpiewu i tańca. Koncertował w kilkunastu krajach; stypendysta Fundación Cristina Heeren i Manolo Sanlúcar.",
  },
};

export type ProgramItem = {
  time: string; end?: string; kind: "koncert" | "warsztaty" | "targi";
  title: string; subtitle: string; place: string; price?: string; artists: string[]; text: string;
};
export type ProgramDay = { date: string; label: string; items: ProgramItem[] };

export const FESTIVAL = {
  name: "Festiwal Flamenco Miasto Krasnali",
  alt: "Ciudad de Duendes",
  edition: "4. edycja",
  dates: "15–22 listopada 2026",
  motto: "Flamenco to nie tylko taniec.",
  intro: [
    "Ciudad de Duendes pokazuje flamenco w całym jego bogactwie: od tradycyjnego flamenco puro, przez spotkania z innymi gatunkami i kulturami, po nowe instrumentarium i współczesne interpretacje.",
    "Baile, czyli taniec, jest jednym z filarów flamenco, ale równie ważne są cante – śpiew – i toque – gra na gitarze. W 4. edycji było więc mniej tańca, a więcej muzyki: trzy wieczory i trzy zupełnie różne oblicza flamenco.",
  ],
  supporters: "Festiwal wspierają Gmina Wrocław, Urząd Marszałkowski Województwa Dolnośląskiego i Ambasada Królestwa Hiszpanii w Polsce.",
  stats: [
    { n: 3, label: "koncerty" },
    { n: 11, label: "artystów" },
    { n: 3, label: "warsztaty" },
    { n: 4, label: "edycje festiwalu" },
  ],
  days: [
    {
      date: "2026-11-15", label: "Niedziela 15.11",
      items: [
        { time: "17:00", kind: "koncert", title: "Que Passa", subtitle: "Flamenco fusion", place: "klasztor", price: "88 zł", artists: ["quepassa"],
          text: "Flamenco spotyka jazz, tango i muzykę świata: gitary, akordeon i cajón. Autorskie kompozycje Jarosława Dzienia i utwory mistrzów – Piazzolli, Al Di Meoli, Paco de Lucíi czy Johna McLaughlina." },
      ],
    },
    {
      date: "2026-11-21", label: "Sobota 21.11",
      items: [
        { time: "10:00", end: "12:00", kind: "warsztaty", title: "Warsztaty tańca flamenco", subtitle: "z Lucíą Mantovani", place: "rosa", price: "150 zł (120 zł z newsletterem)", artists: ["lucia"],
          text: "Dwie godziny pracy nad techniką, rytmem i ekspresją baile flamenco." },
        { time: "12:00", end: "13:00", kind: "warsztaty", title: "Warsztaty rytmiczne dla dzieci", subtitle: "7–12 lat, z Borją Soto", place: "ksiegarnia", price: "15 zł", artists: ["borja"],
          text: "Rytm własnego ciała i dłoni: zabawa rytmami flamenco i nie tylko, która rozwija poczucie rytmu i świadomość ciała." },
        { time: "13:00", end: "15:00", kind: "warsztaty", title: "Warsztaty teorii flamenco", subtitle: "z José Ismaelem Sierrą", place: "ksiegarnia", price: "120 zł (96 zł z newsletterem)", artists: ["sierra"],
          text: "Skąd tancerz wie, kiedy wejść? Jak śpiew, gitara i taniec porozumiewają się na scenie? Praktyczne wprowadzenie do języka flamenco." },
        { time: "19:00", kind: "koncert", title: "Laura de los Ángeles", subtitle: "Flamenco piano", place: "klasztor", price: "88 zł", artists: ["laura"],
          text: "Kameralny dialog fortepianu, wiolonczeli i cajónu – flamenco opowiedziane innym językiem, pełne andaluzyjskiej ekspresji." },
      ],
    },
    {
      date: "2026-11-22", label: "Niedziela 22.11",
      items: [
        { time: "17:00", kind: "koncert", title: "Mantovani · Soto · Sierra", subtitle: "Flamenco puro – głos, gitara, taniec", place: "klasztor", price: "88 zł", artists: ["lucia", "borja", "sierra"],
          text: "Troje artystów i trzy języki flamenco na jednej scenie. Gitara podąża za śpiewem i tańcem, a zapateado staje się kolejnym instrumentem." },
      ],
    },
  ] as ProgramDay[],
  fair: "Podczas koncertów i warsztatów w Księgarni Hiszpańskiej działały mini targi flamenco – stoiska z kulturą Hiszpanii poza sceną.",
};

export const ADVENTURE = {
  name: "Hiszpańska Przygoda",
  lead: "Cykl kulturalno-edukacyjny dla dzieci i młodzieży, który przybliża kulturę hiszpańską i latynoską. Wstęp wolny, obowiązywały zapisy.",
  period: "15 października – 5 grudnia 2025",
  paths: [
    { id: "rytm", title: "Terapia Rytmem", who: "prowadzi Borja Soto", place: "zamek",
      text: "Autorskie warsztaty łączące rytm, ruch i pracę z ciałem – wspierają redukcję stresu, poczucie rytmu i koordynację. 12 spotkań po 2 godziny, ok. 12 uczestników.",
      dates: "21.10 – 2.12, wtorki" },
    { id: "taniec", title: "Warsztaty taneczne", who: "prowadzi Jacqueline Laza Carrera", place: "habana",
      text: "Tradycyjne i współczesne tańce świata hiszpańskojęzycznego, głównie Ameryki Łacińskiej: krótka historia tańca, potem kroki i układy. 16 spotkań, środy i piątki.",
      dates: "15.10 – 5.12, środy i piątki" },
    { id: "kino", title: "Klub Kina Hiszpańskojęzycznego", who: "wprowadzenia: dr Dominika Zielińska", place: "przedmiescie",
      text: "Filmy z krajów hiszpańskojęzycznych z eksperckim wprowadzeniem i moderowaną dyskusją o kulturze, historii i społeczeństwie. 7 spotkań.",
      dates: "od 20.10, wybrane poniedziałki" },
  ],
  funding: "Projekt współfinansowany ze środków Urzędu Marszałkowskiego Województwa Dolnośląskiego.",
  partners: ["Centrum na Przedmieściu", "Restauracja La Habana", "Ośrodek Postaw Twórczych Zamek", "Stowarzyszenie NOMADA", "Dolnośląski Specjalny Ośrodek Szkolno-Wychowawczy nr 12", "Radio RAM", "Radio Wrocław"],
};

export const FD_PARTNERS: { name: string; kind: string; logo?: string; w?: number; h?: number }[] = [
  { name: "Gmina Wrocław", kind: "wsparcie", logo: "/img/partnerzy/wroclaw.png", w: 169, h: 74 },
  { name: "Urząd Marszałkowski Województwa Dolnośląskiego", kind: "wsparcie", logo: "/img/partnerzy/dolny-slask.png", w: 199, h: 64 },
  { name: "Ambasada Królestwa Hiszpanii w Polsce", kind: "wsparcie", logo: "/img/partnerzy/ambasada-hiszpanii.png", w: 179, h: 101 },
  { name: "Radio Wrocław", kind: "patronat medialny", logo: "/img/partnerzy/radio-wroclaw.png", w: 280, h: 62 },
  { name: "Radio RAM", kind: "patronat medialny", logo: "/img/partnerzy/radio-ram.png", w: 139, h: 81 },
  { name: "DTV24", kind: "patronat medialny", logo: "/img/partnerzy/dtv24.png", w: 208, h: 67 },
  { name: "Artystyczne Spojrzenie", kind: "partner", logo: "/img/partnerzy/artystyczne-spojrzenie.png", w: 220, h: 212 },
  { name: "KA – International Art Management", kind: "partner", logo: "/img/partnerzy/ka-art-management.png", w: 169, h: 54 },
  { name: "Biletyna", kind: "sprzedaż biletów", logo: "/img/partnerzy/biletyna.png", w: 500, h: 125 },
  { name: "KupBilecik", kind: "sprzedaż biletów", logo: "/img/partnerzy/kupbilecik.png", w: 500, h: 125 },
];

/** Dane strukturalne (schema.org) dla elfandango.pl: organizacja, strona, nadchodzące koncerty z biletami. */
export function fdJsonLd(concerts: { slug: string; artist: string; title: string; date: string; venue: string; city: string; url: string; image: string; lead: string; price: string | null; onSale: boolean; upcoming: boolean }[]): string {
  const org = {
    "@type": "Organization", "@id": `${FD_SITE}/#org`, name: "Fandango Polska", url: `${FD_SITE}/`,
    logo: `${BILETY}/img/fandango-logo-1024.png`, email: FD_EMAIL,
    address: { "@type": "PostalAddress", streetAddress: CONTACT.street, postalCode: CONTACT.postalCode, addressLocality: CONTACT.city, addressCountry: "PL" },
    sameAs: ["https://www.facebook.com/FandangoPolska", "https://www.instagram.com/fandango_polska", ...(MERGED ? [] : [BILETY])],
    identifier: [{ "@type": "PropertyValue", propertyID: "KRS", value: "0000901393" }, { "@type": "PropertyValue", propertyID: "NIP", value: "8992899337" }],
  };
  const site = { "@type": "WebSite", "@id": `${FD_SITE}/#website`, url: `${FD_SITE}/`, name: "Fandango Polska", inLanguage: "pl-PL", publisher: { "@id": `${FD_SITE}/#org` } };
  const events = concerts.map((c) => ({
    "@type": "MusicEvent", name: `${c.artist} – ${c.title}`, startDate: c.date,
    // Szacowany koniec: 2 godziny po rozpoczęciu.
    endDate: new Date(new Date(c.date).getTime() + 2 * 3600000).toISOString(), eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", url: new URL(c.url, FD_SITE).href, image: c.image.startsWith("http") ? c.image : `${BILETY}${c.image}`,
    description: c.lead, location: { "@type": "Place", name: c.venue, address: { "@type": "PostalAddress", addressLocality: c.city, addressCountry: "PL" } },
    performer: { "@type": "PerformingGroup", name: c.artist }, organizer: { "@id": `${FD_SITE}/#org` },
    offers: { "@type": "Offer", url: new URL(c.url, FD_SITE).href, priceCurrency: "PLN", availability: `https://schema.org/${c.onSale ? "InStock" : c.upcoming ? "PreSale" : "SoldOut"}`, ...(c.price ? { price: c.price.replace(/[^0-9,]/g, "").replace(",", ".") } : {}) },
  }));
  return JSON.stringify({ "@context": "https://schema.org", "@graph": [org, site, ...events] }).replace(/</g, "\\u003c");
}
