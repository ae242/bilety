import type { Draft } from ".";

const A = "/img/artykuly";

export const FLAMENCO_START_WROCLAW: Draft = {
  no: 24,
  home: "fandango",
  noTickets: true,
  slug: "gdzie-zaczac-flamenco-we-wroclawiu-zajecia-dla-poczatkujacych",
  title: "Gdzie we Wrocławiu zacząć flamenco? Zajęcia dla początkujących w 2027 roku",
  seoTitle: "Flamenco we Wrocławiu dla początkujących – gdzie zacząć",
  lead: "Nie trzeba hiszpańskich korzeni ani tanecznego doświadczenia. Sprawdziliśmy, gdzie we Wrocławiu można postawić pierwsze kroki flamenco, ile to kosztuje i o co zapytać przed zapisami.",
  city: "Wrocław",
  image: { src: `${A}/flamenco-start-wroclaw.jpg`, w: 1920, h: 1080, alt: "Tancerka flamenco w sukni w groszki, obok dwóch muzyków wybija rytm dłońmi", caption: "Koncert „Mi primer paso” we Wrocławiu, 2025. Fot. Kamil Bartnik." },
  section: "Poradnik widza",
  keywords: ["flamenco Wrocław", "nauka flamenco", "taniec flamenco dla początkujących", "zajęcia flamenco", "Wrocław"],
  ctaLinks: [{ href: "https://elfandango.pl/#kalendarz", label: "Kalendarz wydarzeń flamenco" }],
  body: [
    { p: "Styczeń to dobry moment na postanowienia. Jeśli jedno z nich brzmi „wreszcie spróbuję flamenco”, we Wrocławiu macie gdzie zacząć. Nie trzeba partnera, hiszpańskiego ani wcześniejszych lekcji tańca." },
    { p: "Poniższe informacje pochodzą ze stron szkół i klubów, stan na 1 stycznia 2027. Godziny i wolne miejsca zmieniają się w trakcie sezonu, więc przed pierwszą wizytą zadzwońcie." },
    { h: "Dla zupełnie początkujących: Klub Anima" },
    { p: "Wrocławski Klub Anima przy ul. Pilczyckiej 47 prowadzi piątkowe zajęcia z tańca flamenco. Uczy Katarzyna Radułowicz, tancerka i choreografka, która od 1999 roku ma we Wrocławiu własną szkołę, Centrum Flamenco." },
    { list: [
      "Piątki: 17:00–18:00 i 18:00–19:00",
      "Opłata: 200 zł za miesiąc, z góry przed pierwszymi zajęciami",
      "Zapisy: Klub Anima, tel. 71 351 12 71",
    ] },
    { h: "Centrum Flamenco: kolejne stopnie" },
    { p: "Kto złapie bakcyla, znajdzie w Centrum Flamenco Katarzyny Radułowicz dalsze grupy. Szkoła prowadzi zajęcia w kilku miejscach Wrocławia, między innymi w szkole tańca La Rosa Negra przy ul. Braniborskiej 14. Organizuje też kursy weekendowe, na których można skupić się na jednej rzeczy, na przykład na technice stepu. Aktualny grafik jest na stronie centrumflamenco.pl." },
    { h: "Znacie już podstawy? 11 Dom" },
    { p: "W 11 Domu przy ul. Powstańców Śląskich 58d Magdalena Sajko prowadzi w środy od 18:30 do 19:30 kurs dla osób, które znają podstawy i szybko się uczą. Cykl sześciu godzin kosztuje 390 zł. To nie jest grupa od zera, ale dobry adres dla tych, którzy kiedyś tańczyli i chcą wrócić." },
    { img: { src: "/img/festiwal/2026-puro-palmas.jpg", w: 1920, h: 1280, alt: "Tancerka i śpiewak wybijają palmas, obok gra gitarzysta", caption: "Palmas, czyli rytm wybijany dłońmi. Koncert „Flamenco puro” w Sali Witrażowej, 2026. Fot. Kuba Pitner." } },
    { h: "Warsztaty na jeden weekend" },
    { p: "Nie chcecie od razu zapisywać się na cały sezon? Zostają warsztaty. Do Wrocławia przyjeżdża ze swoją akademią Flamenco Mundo hiszpański tancerz Fran Chafino, a oprócz tańca bywają tam też śpiew, cajón i gitara. Terminy ogłaszają organizatorzy na flamencomundo.com." },
    { p: "Warsztaty towarzyszą również naszemu listopadowemu Festiwalowi Flamenco Miasto Krasnali. W 2026 roku Lucía Mantovani prowadziła zajęcia taneczne, były też warsztaty teorii flamenco." },
    { h: "Co zabrać na pierwsze zajęcia" },
    { p: "Specjalne buty i suknia mogą poczekać. Na początek wystarczy wygodny strój i buty, w których stopa stoi pewnie, najlepiej na niewielkim, stabilnym obcasie. Przed zakupem czegokolwiek zapytajcie instruktorkę, czego używa jej grupa." },
    { h: "O co zapytać przy zapisach" },
    { list: [
      "Czy grupa zaczyna od zera, czy można do niej dołączyć w środku sezonu",
      "Jakie buty są potrzebne na pierwszych zajęciach",
      "Czy można przyjść raz na próbę i ile to kosztuje",
      "Czy honorowane są karty sportowe",
    ] },
    { p: "Uczycie gry na gitarze flamenco, śpiewu albo cajónu we Wrocławiu? Napiszcie do nas na biuro@elfandango.pl, chętnie uzupełnimy ten przewodnik." },
  ],
  sources: [
    { title: "Wrocławski Klub Anima – Taniec Flamenco", url: "https://klubanima.pl/zajecia/teatr-tanca-16/" },
    { title: "Centrum Flamenco Katarzyny Radułowicz", url: "https://centrumflamenco.pl/" },
    { title: "11 Dom – Flamenco", url: "https://11dom.pl/zajecia/taniec/flamenco/" },
    { title: "Flamenco Mundo – warsztaty", url: "https://flamencomundo.com/en/workshops/" },
  ],
};
