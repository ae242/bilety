/** Treści koncertów spoza cyklu Jesse Cook („Inne koncerty”), wg sluga wydarzenia. */

export type ConcertContent = {
  artist: string;
  artistShort: string;
  /** Tytuł programu / trasy. */
  program: string;
  tagline: string;
  kicker: string;
  lead: string;
  bio: string[];
  instruments: string[];
  facts: { label: string; value: string }[];
  hero: { src: string; alt: string; w: number; h: number };
  square: string;
  og: { src: string; w: number; h: number; alt: string };
  gallery: { src: string; alt: string; w: number; h: number; credit?: string }[];
  videos: { title: string; url: string }[];
  venue: { about: string; access: string; mapsQuery: string; url?: string };
  /** Cena w dniu koncertu (grosze) – tylko informacyjnie, sprzedaż przy wejściu. */
  doorPriceGrosze?: number;
  otherSellers: { name: string; url: string }[];
  contact: { info: string; press: { name: string; phone: string; email: string } };
  credits: string;
  faq: { q: string; a: string }[];
  genres: string[];
  sameAs: string[];
};

const R = "/img/restecki";

export const CONCERTS: Record<string, ConcertContent> = {
  "piotr-restecki-wroclaw-2027": {
    artist: "Piotr „Restek” Restecki",
    artistShort: "Piotr Restecki",
    program: "Ritual",
    tagline: "Solowy koncert o brzmieniu całego zespołu",
    kicker: "Fingerstyle · gitara harfowa · handpan",
    lead:
      "W niedzielę 21 lutego 2027 o godz. 18.00 we wrocławskiej Klubokawiarni Mleczarnia wystąpi Piotr „Restek” Restecki – gitarzysta fingerstyle, multiinstrumentalista i kompozytor. Podczas solowego koncertu zagra m.in. na gitarze akustycznej, gitarze harfowej i handpanie.",
    bio: [
      "W rękach Piotra Resteckiego gitara akustyczna prowadzi melodię, gra partię basu i nadaje utworowi perkusyjny puls. Muzyk potrafi połączyć te trzy role w jednej partii i sprawić, że pojedynczy instrument brzmi jak cały zespół. W Mleczarni sięgnie także po gitarę harfową, która od niedawna poszerza jego paletę brzmień. Na scenie pojawią się również handpan i inne instrumenty, a w niektórych utworach Restecki wykorzysta własny głos.",
      "Punktem wyjścia dla jego autorskich kompozycji bywają zarówno inspiracje różnymi gatunkami muzyki, jak i osobiste doświadczenia. Stąd tak różne nastroje utworów – od gęstych, rytmicznych partii po fragmenty, w których pojedyncze dźwięki mają czas wybrzmieć. Ostatnio muzyk coraz częściej czerpie z kultur Wschodu i muzyki medytacyjnej. W kameralnej Mleczarni publiczność będzie mogła z bliska zobaczyć, jak pod palcami jednego muzyka powstają kolejne warstwy utworu.",
      "Restek występował na jednej scenie m.in. z Tommym Emmanuelem, Jesse Cookiem, Prestonem Reedem i Jonem Gommem. Szerszej publiczności dał się poznać jako finalista pierwszej edycji programu „Must Be the Music. Tylko muzyka” w 2011 roku. Występował kilkukrotnie w ramach Gitarowego Rekordu Świata, a w 2016 roku zasiadał w jury międzynarodowego konkursu Guitar Masters we Wrocławiu w kategorii „fingerstyle” i wystąpił na jego gali finałowej.",
    ],
    instruments: ["gitara akustyczna (fingerstyle)", "gitara harfowa", "handpan", "głos"],
    facts: [
      { value: "1 muzyk", label: "brzmienie całego zespołu" },
      { value: "2011", label: "finał „Must Be the Music”" },
      { value: "2016", label: "jury Guitar Masters (fingerstyle)" },
      { value: "79 zł", label: "przedsprzedaż online" },
    ],
    hero: { src: `${R}/restecki-harp-guitar.jpg`, alt: "Piotr Restecki gra na gitarze harfowej na scenie w turkusowym świetle", w: 1600, h: 1066 },
    square: `${R}/restecki-1x1.jpg`,
    og: { src: `${R}/restecki-ritual-og.jpg`, w: 1200, h: 628, alt: "Piotr „Restek” Restecki – Ritual, 21.02.2027, Mleczarnia Wrocław" },
    gallery: [
      { src: `${R}/restecki-mleczarnia-scena.jpg`, alt: "Piotr Restecki na scenie Klubokawiarni Mleczarnia we Wrocławiu", w: 733, h: 1100 },
      { src: `${R}/restecki-handpan.jpg`, alt: "Piotr Restecki gra na handpanie", w: 1100, h: 837, credit: "fot. Michał Leszczyński" },
      { src: `${R}/restecki-gitara-harfowa.jpg`, alt: "Gitara harfowa w dłoniach Piotra Resteckiego", w: 733, h: 1100 },
      { src: `${R}/restecki-portret.jpg`, alt: "Czarno-biały portret Piotra Resteckiego z gitarą harfową", w: 734, h: 1100, credit: "fot. Dorota Wólczyńska" },
      { src: `${R}/restecki-gitara-elektryczna.jpg`, alt: "Piotr Restecki z kolorową gitarą podczas plenerowego koncertu", w: 1100, h: 781, credit: "fot. Michał Leszczyński" },
    ],
    videos: [
      { title: "The Ritual – handpan i gitara harfowa", url: "https://www.youtube.com/watch?v=i3mjHbVoXVA" },
      { title: "Notturno Con Fuoco", url: "https://www.youtube.com/watch?v=1tgvIBtAyl8" },
    ],
    venue: {
      about:
        "Klubokawiarnia Mleczarnia to jedno z najbardziej klimatycznych miejsc wrocławskiej Dzielnicy Czterech Świątyń – ceglane ściany i kameralna sala koncertowa, w której słuchacze siedzą kilka metrów od artysty.",
      access: "Centrum Wrocławia, ul. Pawła Włodkowica 5 – kilka minut pieszo od Rynku i placu Solnego.",
      mapsQuery: "Klubokawiarnia Mleczarnia, ul. Pawła Włodkowica 5, Wrocław",
    },
    doorPriceGrosze: 9000,
    otherSellers: [
      { name: "Biletyna", url: "https://bilety.io/pdiQy" },
      { name: "Kupbilecik", url: "https://kbq.pl/230349" },
    ],
    contact: {
      info: "kasia@elfandango.pl",
      press: { name: "Katarzyna Krzysztyniak", phone: "793 355 877", email: "kasia@elfandango.pl" },
    },
    credits: "Zdjęcia: materiały prasowe artysty; fot. Dorota Wólczyńska, Michał Leszczyński, foto@sznajder.org.",
    faq: [
      { q: "Czy bilety są numerowane?", a: "Nie. Bilet uprawnia do wejścia na koncert, miejsca na sali zajmuje się według kolejności przybycia." },
      { q: "Ile kosztuje bilet?", a: "W przedsprzedaży online bilet kosztuje 79 zł (bez prowizji na tej stronie). W dniu koncertu bilety przy wejściu kosztują 90 zł – o ile zostaną wolne miejsca." },
      { q: "Do kiedy trwa sprzedaż online?", a: "Przedsprzedaż online kończy się dzień przed koncertem, o północy 20/21 lutego 2027. Potem bilety będą dostępne tylko przy wejściu." },
      { q: "Jak dostanę bilet?", a: "Po opłaceniu zamówienia bilety z kodami QR przyjdą e-mailem jako PDF. Przy wejściu wystarczy pokazać kod na telefonie." },
      { q: "Ile biletów mogę kupić?", a: "W jednym zamówieniu do 10 biletów. Zamówienia grupowe i niestandardowe: kasia@elfandango.pl." },
    ],
    genres: ["fingerstyle", "gitara akustyczna", "world music", "muzyka medytacyjna"],
    sameAs: [],
  },
};
