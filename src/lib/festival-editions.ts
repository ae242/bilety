/** Archiwum edycji Festiwalu Flamenco Miasto Krasnali (Ciudad de Duendes) – podstrony elfandango.pl/festiwal. Źródło: press kity i fotorelacje z Dysku Fandango. */
import type { Shot } from "@/components/fandango/Gallery";
import { FESTIVAL, PLACES } from "./fandango";

export type EdEvent = { date: string; time?: string; kind: "koncert" | "finał" | "inauguracja" | "warsztaty" | "targi"; title: string; who?: string; place: string; text?: string };
export type Edition = {
  year: number; n: string; slug: string; dates: string; /** dane schema.org */ start: string; end: string; venue: { name: string; address: string }; motto?: string; lead: string; intro: string[];
  hero: { src: string; alt: string; credit: string };
  stats: { n: string; label: string }[];
  program: EdEvent[];
  workshops?: string[];
  gallery: Shot[];
  galleryNote?: string;
  videos?: { title: string; url: string }[];
  links?: { title: string; url: string }[];
  press?: string;
  support: string;
};

const F = "/img/festiwal";
const shot = (file: string, alt: string, label: string, credit: string, o: Partial<Shot> = {}): Shot => ({ src: `${F}/${file}`, alt, label, credit, ...o });
const SK = PLACES.klasztor.name + ", Wrocław";
const KLASZTOR = { name: PLACES.klasztor.name, address: PLACES.klasztor.address };
const NFM = { name: "Narodowe Forum Muzyki", address: "pl. Wolności 1, Wrocław" };

const C23 = { jp: "fot. Jarek Pępkowski", kb: "fot. Kamil Bartnik", tr: "fot. Tomasz Rykała" };
const C24 = "fot. Ewa Golanowska";
const C25 = { kb: "fot. Kamil Bartnik", kp: "fot. Kuba Pitner" };
const C26 = { kp: "fot. Kuba Pitner", kz: "fot. Kazimierz Ździebło" };

export const EDITIONS: Edition[] = [
  {
    year: 2026, n: "IV edycja", slug: "2026", start: "2026-11-15", end: "2026-11-22", venue: KLASZTOR, dates: "15–22 listopada 2026", motto: FESTIVAL.motto,
    lead: "Mniej tańca, więcej muzyki: trzy wieczory i trzy zupełnie różne oblicza flamenco – fusion, fortepian i flamenco puro.",
    intro: FESTIVAL.intro,
    hero: { src: `${F}/2026-que-passa.jpg`, alt: "Dwóch gitarzystów zespołu Que Passa na scenie", credit: "Que Passa, fot. Paweł Stańko" },
    stats: FESTIVAL.stats.filter((s) => s.label !== "edycje festiwalu").map((s) => ({ n: String(s.n), label: s.label })),
    program: FESTIVAL.days.flatMap((d) => d.items.map((i) => ({
      date: d.label, time: i.time + (i.end ? `–${i.end}` : ""), kind: i.kind === "koncert" && d.date === "2026-11-22" ? "finał" as const : i.kind,
      title: i.title, who: i.subtitle, place: PLACES[i.place]?.name ?? i.place, text: i.text,
    }))),
    gallery: [
      shot("2026-que-passa-gitara.jpg", "Gitarzysta zespołu Que Passa pochylony nad gitarą flamenco", "Que Passa", C26.kp, { wide: true }),
      shot("2026-que-passa-cajon.jpg", "Perkusista na cajónie i gitarzysta zespołu Que Passa", "Que Passa", C26.kp),
      shot("2026-warsztaty-teoria.jpg", "Gitarzysta i uczestnicy warsztatów w Księgarni Hiszpańskiej", "Warsztaty teorii flamenco", ""),
      shot("2026-warsztaty-taniec.jpg", "Grupa tancerek w czarnych strojach podczas zajęć w studiu tańca", "Warsztaty tańca", "", { wide: true }),
      shot("2026-laura-fortepian.jpg", "Pianistka śpiewa i gra przy klawiaturze na tle ceglanej ściany", "Laura de los Ángeles", C26.kz),
      shot("2026-laura-wiolonczela.jpg", "Wiolonczelista w trakcie gry, rozmyty ruch smyczka", "Flamenco piano – wiolonczela", C26.kz),
      shot("2026-laura-manton.jpg", "Tancerka w czerwonej sukni wiruje z jasnym mantonem", "Laura de los Ángeles – Flamenco piano", C26.kz, { wide: true }),
      shot("2026-puro-gitara.jpg", "Czarno-białe zdjęcie gitarzysty flamenco na scenie", "Flamenco puro – gitara", C26.kp),
      shot("2026-puro-palmas.jpg", "Tancerka i śpiewak wybijają palmas, obok gra gitarzysta", "Flamenco puro – palmas", C26.kp),
      shot("2026-puro-sala.jpg", "Sala Witrażowa pełna widzów, na scenie tancerka z mantonem, śpiewak i gitarzysta", "Flamenco puro w Sali Witrażowej", C26.kp, { wide: true }),
      shot("2026-puro-manton.jpg", "Tancerka w czerwonej sukni i haftowanym mantonie, za nią śpiewak i gitarzysta", "Flamenco puro – taniec", C26.kp),
      shot("2026-publicznosc.jpg", "Publiczność bije brawo na stojąco w Starym Klasztorze", "Brawa po finale", C26.kp),
    ],
    support: `${FESTIVAL.supporters} Patronat medialny: Radio Wrocław, Radio RAM, DTV, Artystyczne Spojrzenie.`,
  },
  {
    year: 2025, n: "III edycja", slug: "2025", start: "2025-11-09", end: "2025-11-23", venue: KLASZTOR, dates: "9, 16 i 23 listopada 2025",
    lead: "Trzy niedziele w Sali Witrażowej Starego Klasztoru: debiut młodych artystów, Międzynarodowy Dzień Flamenco z Los Duendes i finałowy „Flamenco Cabaré” z Sewilli.",
    intro: [
      "Trzecia edycja przeniosła festiwal na listopadowe niedziele. Otworzył ją koncert „Mi primer paso” – pierwszy krok na scenie dla artystów, którzy dopiero budują swoją drogę we flamenco, zakończony wspólnym fin de fiesta.",
      "16 listopada, w Międzynarodowy Dzień Flamenco, zagrał wrocławski zespół Los Duendes z programem „Mitologías Personales”, a po koncercie odbył się jam session. Finałem był spektakl „Flamenco Cabaré” zespołu Choni Cía. Flamenca – laureatki nagród Giraldillo i Lorca.",
      "Wokół koncertów działały warsztaty – od darmowych zajęć z palmas po kurs tańca z La Choni – oraz mini targi flamenco.",
    ],
    hero: { src: `${F}/2025-los-duendes-manton.jpg`, alt: "Tancerka w czerwonej sukni z mantonem podczas koncertu Los Duendes w Starym Klasztorze", credit: `Los Duendes, ${C25.kp}` },
    stats: [{ n: "3", label: "koncerty" }, { n: "3", label: "warsztaty" }, { n: "3", label: "niedziele" }, { n: "88 zł", label: "bilet na koncert" }],
    program: [
      { date: "Niedziela 9.11", kind: "inauguracja", title: "Mi primer paso", who: "Luiza Romanowska, Jesús Fajardo, Michał Krygowski · fin de fiesta: Soto y Kowal", place: SK },
      { date: "Niedziela 16.11", kind: "koncert", title: "Los Duendes – „Mitologías Personales”", who: "Borja Soto, Rainer Maria Nero, Jan Mazur, Carlos Ronda Mas, Dorota Dzięcioł", place: SK, text: "Koncert w Międzynarodowy Dzień Flamenco, po nim jam session. Album zespołu „Misalliance” (2023) trafił na 7. miejsce folkowej listy Dobrzyńskiego, a utwór „Fantasía” na 1. miejsce listy Radia Wnet." },
      { date: "Niedziela 23.11", kind: "finał", title: "Flamenco Cabaré", who: "Choni Cía. Flamenca: Asunción Pérez „Choni”, Estrella Távora, José Torres", place: SK, text: "Spektakl z Sewilli zespołu nagradzanego Giraldillo i nagrodą Lorca." },
    ],
    workshops: ["Terapia Rytmem – palmas (wstęp wolny)", "Cajón z Borją Soto", "Taniec flamenco z La Choni (Studio Tańca Miura)", "Mini targi flamenco"],
    gallery: [
      shot("2025-los-duendes-scena.jpg", "Zespół Los Duendes na scenie Sali Witrażowej", "Los Duendes – „Mitologías Personales”", C25.kp, { wide: true }),
      shot("2025-choni-kastaniety.jpg", "Tancerka z kastanietami w czerwonym kapeluszu", "Flamenco Cabaré – finał", C25.kb, { tall: true }),
      shot("2025-mi-primer-paso-trio.jpg", "Śpiewak, gitarzysta i tancerka na scenie", "Mi primer paso", C25.kb),
      shot("2025-mi-primer-paso-manton.jpg", "Tancerka z niebieskim mantonem", "Mi primer paso – fin de fiesta", C25.kb, { tall: true }),
      shot("2025-los-duendes-skrzypce.jpg", "Perkusista i skrzypek zespołu Los Duendes", "Los Duendes", C25.kp),
      shot("2025-choni-scena.jpg", "Śpiewaczka na scenie Starego Klasztoru", "Flamenco Cabaré", C25.kb, { tall: true }),
      shot("2025-mi-primer-paso-taniec.jpg", "Tancerka w sukni w groszki, obok muzycy wybijają palmas", "Mi primer paso", C25.kb, { wide: true }),
      shot("2025-choni-uklon.jpg", "Tancerka i gitarzysta po koncercie", "Ukłon po finale", C25.kb, { tall: true }),
    ],
    support: "Festiwal współfinansował Urząd Marszałkowski Województwa Dolnośląskiego, wsparcie: Ambasada Królestwa Hiszpanii w Polsce. Sponsorzy: Co to Wino / Vinos Soto i Bodegas Barbadillo.",
  },
  {
    year: 2024, n: "II edycja", slug: "2024", start: "2024-10-12", end: "2024-10-20", venue: NFM, dates: "12–20 października 2024",
    lead: "Cztery wieczory z tańcem w roli głównej i 25 muzyków z Hiszpanii, Polski, Argentyny, Armenii i Kuby – od Sali Głównej NFM po klubową scenę.",
    intro: [
      "Druga edycja otworzyła się w Sali Głównej Narodowego Forum Muzyki jedynym w Polsce koncertem Dorantesa z udziałem Pastory Galván – jubileuszem 25-lecia płyty „Orobroy”.",
      "Potem festiwal zszedł na mniejsze sceny: „Flamenco Internacional” w Prozie połączyło artystów z Argentyny, Hiszpanii i Armenii, a „Flassico y Cante” w Firleju zestawiło flamenco z saksofonem i gitarą klasyczną.",
      "Na finał Barcelona Flamenco Ballet przywiózł do NFM „Carmen” – spektakl z dziesięciorgiem tancerzy i czwórką muzyków, z muzyką Ivána Péreza.",
    ],
    hero: { src: `${F}/2024-carmen-zespol.jpg`, alt: "Barcelona Flamenco Ballet w spektaklu Carmen na scenie NFM", credit: `Barcelona Flamenco Ballet, ${C24}` },
    stats: [{ n: "4", label: "wieczory" }, { n: "25", label: "muzyków" }, { n: "5", label: "krajów" }, { n: "2", label: "koncerty w NFM" }],
    program: [
      { date: "Sobota 12.10", kind: "inauguracja", title: "Dorantes ft. Pastora Galván – 25 lat „Orobroy”", who: "z Manuelem de la Tomasą i Sergio Fargasem", place: "Narodowe Forum Muzyki, Sala Główna", text: "Jedyny koncert w Polsce." },
      { date: "Niedziela 13.10", kind: "koncert", title: "Flamenco Internacional", who: "Clarisa Di Salvo (AR), Borja Soto (ES), Vahan Davtyan (AM)", place: "Proza, Wrocław" },
      { date: "Piątek 18.10", kind: "koncert", title: "Flassico y Cante", who: "Małgorzata Wołyńczyk, Alicja Wołyńczyk-Raniszewska (saksofon), Kamil Urbański (gitara), Fernando Caballo Ponse (cante)", place: "Firlej, Wrocław" },
      { date: "Niedziela 20.10", kind: "finał", title: "Barcelona Flamenco Ballet – „Carmen”", who: "10 tancerzy i 4 muzyków, muzyka: Iván Pérez", place: "Narodowe Forum Muzyki" },
    ],
    gallery: [
      shot("2024-carmen-duet.jpg", "Para tancerzy w spektaklu Carmen", "Carmen – finał w NFM", C24, { wide: true }),
      shot("2024-internacional-taniec.jpg", "Tancerka podczas koncertu Flamenco Internacional", "Flamenco Internacional", C24, { tall: true }),
      shot("2024-nfm-otwarcie.jpg", "Organizatorzy festiwalu na scenie NFM przed finałem", "Przed finałem w NFM", C24),
      shot("2024-flassico-taniec.jpg", "Tancerka podczas koncertu Flassico y Cante", "Flassico y Cante", C24, { tall: true }),
      shot("2024-internacional-gitara.jpg", "Gitarzysta podczas koncertu Flamenco Internacional", "Flamenco Internacional", C24),
      shot("2024-flassico-cante.jpg", "Śpiewak i muzycy w klubie Firlej", "Flassico y Cante", C24),
      shot("2024-carmen-uklon.jpg", "Ukłon zespołu Barcelona Flamenco Ballet", "Carmen – ukłon", C24, { wide: true }),
      shot("2024-flassico-tancerka.jpg", "Tancerka flamenco w klubie Firlej", "Flassico y Cante", C24, { tall: true }),
      shot("2024-carmen-zespol.jpg", "Zespół Barcelona Flamenco Ballet na scenie", "Carmen", C24),
    ],
    videos: [
      { title: "Dorantes ft. Pastora Galván – zapowiedź koncertu w NFM", url: "https://youtu.be/ZD2dEzEE8dM" },
      { title: "Barcelona Flamenco Ballet – „Carmen”", url: "https://youtu.be/sxFiKDjKSMo" },
      { title: "Barcelona Flamenco Ballet – zwiastun", url: "https://youtu.be/D7BE7zODbfg" },
    ],
    links: [{ title: "Zdjęcia z inauguracji (Dorantes i Pastora Galván) – Portal Informacji Kulturalnej", url: "https://pik.wroclaw.pl/paco-de-lucia-klawiszy-festiwal-flamenco-miasto-krasnali/" }],
    support: "Festiwal wsparli Urząd Marszałkowski Województwa Dolnośląskiego i Ambasada Królestwa Hiszpanii w Polsce.",
  },
  {
    year: 2023, n: "I edycja", slug: "2023", start: "2023-10-03", end: "2023-11-26", venue: KLASZTOR, dates: "3 października – 26 listopada 2023",
    lead: "Pierwszy Międzynarodowy Festiwal Flamenco Miasto Krasnali: 5 koncertów, 20 artystów, kilkanaście godzin warsztatów i finał z Farru w Imparcie.",
    intro: [
      "Festiwal narodził się z comiesięcznych Wieczorów Flamenco. Pierwszą edycję przygotowaliśmy razem z agencją KA – International Art Management; dyrektorem artystycznym był Borja Soto, a dyrektorką zarządzającą Katarzyna Krzysztyniak.",
      "Październikowa część odbyła się w Sali Witrażowej Starego Klasztoru: innowacje i fuzje Los Duendes, ogień tablao w „Fuego”, polska scena we „Flamenco Polaco” i gitara Manuela Montero – laureata ośmiu nagród, m.in. Niño Ricardo i Sabicas.",
      "Wielkim finałem 25 listopada był spektakl „Por un sueño” (Na sen) tancerza Farru i jego zespołu w Centrum Sztuki Impart. Programowi towarzyszyły warsztaty gitary, tańca i kastanietów, warsztaty kulinarne i trzydniowe mini targi.",
    ],
    hero: { src: `${F}/2023-farru-final.jpg`, alt: "Farru tańczy na scenie Impartu podczas finału festiwalu", credit: `Farru, ${C23.kb}` },
    stats: [{ n: "5", label: "koncertów" }, { n: "20", label: "artystów" }, { n: "10+", label: "godzin warsztatów" }, { n: "3", label: "dni mini targów" }],
    program: [
      { date: "Środa 4.10", kind: "inauguracja", title: "Los Duendes – „Noc innowacji i fuzji”", place: SK },
      { date: "Piątek 6.10", kind: "koncert", title: "Fuego", who: "Fabiola García, Borja Soto, Javier Gómez", place: SK },
      { date: "Sobota 7.10", kind: "koncert", title: "Flamenco Polaco", who: "Dorota Dzięcioł, Magdalena Siwecka, Sławomir Dolata, Damian Kowaliński", place: SK },
      { date: "Niedziela 8.10", kind: "koncert", title: "Manuel Montero Trio – „Confluencia”", place: SK },
      { date: "Sobota 25.11", kind: "finał", title: "Farru – „Por un sueño” (Na sen)", who: "z Rafaelem de Utrerą, Antonio Villarem, Pedro Maríą Peñą, José Gálvezem i Paco Vegą", place: "Centrum Sztuki Impart, Wrocław" },
    ],
    workshops: ["Gitara – Rainer Maria Nero, Manuel Montero, Pedro María Peña", "Tablao i kastaniety – Fabiola García i Javier Gómez", "Taniec – Cristina Benítez i Farru", "Warsztaty kulinarne i mini targi"],
    gallery: [
      shot("2023-farru-solo.jpg", "Farru w tańcu solowym", "Farru – „Por un sueño”", C23.kb, { tall: true }),
      shot("2023-los-duendes-scena.jpg", "Zespół Los Duendes na scenie Starego Klasztoru", "Los Duendes – inauguracja", C23.jp, { wide: true }),
      shot("2023-polaco-tancerka.jpg", "Tancerka podczas koncertu Flamenco Polaco", "Flamenco Polaco", C23.tr, { tall: true }),
      shot("2023-los-duendes-borja.jpg", "Śpiewak zespołu Los Duendes", "Los Duendes", C23.jp),
      shot("2023-farru-uklon.jpg", "Zespół Farru kłania się publiczności Impartu", "Finał w Imparcie", C23.kb),
      shot("2023-polaco-manton.jpg", "Tancerka z mantonem", "Flamenco Polaco", C23.tr, { tall: true }),
      shot("2023-los-duendes-wokalistka.jpg", "Wokalistka zespołu Los Duendes", "Los Duendes", C23.jp),
      shot("2023-polaco-scena.jpg", "Artyści Flamenco Polaco na scenie", "Flamenco Polaco", C23.tr, { wide: true }),
      shot("2023-los-duendes-perkusja.jpg", "Perkusista zespołu Los Duendes", "Los Duendes", C23.jp),
      shot("2023-farru-final.jpg", "Farru na scenie Impartu", "Farru", C23.kb, { wide: true }),
    ],
    videos: [{ title: "Farru – „Por un sueño”, finał festiwalu w Imparcie", url: "https://youtu.be/XPahShiJCkE" }],
    press: "O pierwszej edycji pisali i mówili m.in. Radio Wrocław, Gazeta Wrocławska, Gazeta Wyborcza, wroclaw.pl, Visit Wrocław, JazzPRESS i Portal Informacji Kulturalnej.",
    support: "Festiwal wsparł Urząd Marszałkowski Województwa Dolnośląskiego. Partnerzy: Wrocławskie Towarzystwo Gitarowe, Księgarnia Hiszpańska.",
  },
];

export const edition = (slug: string) => EDITIONS.find((e) => e.slug === slug);
export const ytId = (url: string) => url.match(/(?:youtu\.be\/|v=)([\w-]{11})/)?.[1] ?? null;

/** Edycja jako Festival (schema.org) – Google wymaga daty i miejsca także przy wpisach w EventSeries. */
export const editionLd = (e: Edition, site: string) => ({
  "@type": "Festival", name: `${e.n} Festiwalu Flamenco Miasto Krasnali`, url: `${site}/festiwal/${e.slug}`,
  description: e.lead, image: `${site}${e.hero.src}`, startDate: e.start, endDate: e.end,
  eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  location: { "@type": "Place", name: e.venue.name, address: e.venue.address },
  organizer: { "@type": "Organization", name: "Fandango Polska", url: site },
});
