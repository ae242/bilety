import type { Draft } from ".";

const A = "/img/artykuly";
const FOT = "Fot. Łukasz Rajchert / NFM.";

export const NFM_SALA_GLOWNA: Draft = {
  no: 22,
  home: "fandango",
  slug: "sala-glowna-nfm-wroclaw-akustyka-miejsca-jesse-cook",
  title: "Sala Główna NFM. Tu w listopadzie 2027 roku zagra Jesse Cook",
  seoTitle: "Sala Główna NFM we Wrocławiu: miejsca, balkony, akustyka",
  lead: "1800 miejsc, trzy balkony i akustyka, którą można stroić pod konkretny koncert. Pokazujemy salę, w której 28 listopada 2027 roku wystąpi Jesse Cook.",
  city: "Wrocław", event: "jesse-cook-wroclaw-2027", cta: "Jesse Cook we Wrocławiu 28.11.2027 – plan sali",
  image: { src: `${A}/h-nfm-sala-glowna-16x9.jpg`, w: 1920, h: 1080, alt: "Sala Główna NFM widziana z góry: drewniana widownia, estrada z pulpitami, organy i białe krawędzie balkonów", caption: `Sala Główna Narodowego Forum Muzyki. ${FOT}` },
  section: "Poradnik widza",
  keywords: ["Sala Główna NFM", "Narodowe Forum Muzyki", "Wrocław", "akustyka", "plan sali", "balkon", "Jesse Cook", "koncert 2027"],
  sources: [
    { title: "NFM: The Main Hall", url: "https://www.nfm.wroclaw.pl/en/about-us/the-venue/the-main-hall" },
    { title: "NFM: Wynajem sal", url: "https://nfm.wroclaw.pl/budynek-nfm-wynajmy" },
    { title: "Culture.pl: Narodowe Forum Muzyki we Wrocławiu", url: "https://culture.pl/pl/dzielo/narodowe-forum-muzyki-we-wroclawiu" },
  ],
  body: [
    { p: "Narodowe Forum Muzyki im. Witolda Lutosławskiego stoi przy placu Wolności 1 i działa od 2015 roku. Budynek zaprojektowała pracownia Kuryłowicz & Associates. W środku są cztery sale koncertowe. Największa to Sala Główna, dziś pod nazwą Sala Główna ORLEN." },
    { img: { src: `${A}/nfm-budynek.jpg`, w: 1920, h: 1280, alt: "Gmach Narodowego Forum Muzyki z brązową elewacją i wysokim przeszklonym wejściem od strony placu Wolności", caption: `NFM od strony placu Wolności. ${FOT}` } },
    { h: "1800 miejsc i trzy balkony" },
    { p: "Sala mieści około 1800 osób. Widownia dzieli się na parter, amfiteatr, miejsca na chórze i trzy balkony. Drugi balkon biegnie także nad chórem, więc otacza estradę." },
    { p: "Układ nie zawsze jest taki sam. Pięć pierwszych rzędów parteru można dostawić albo usunąć, zależnie od wielkości zespołu. Miejsca na chórze bywają w całości lub częściowo zajęte przez śpiewaków." },
    { img: { src: `${A}/nfm-sala-z-estrady.jpg`, w: 1920, h: 1280, alt: "Widok z estrady na pusty parter, amfiteatr i trzy balkony Sali Głównej NFM", caption: `Widownia z perspektywy muzyków. ${FOT}` } },
    { h: "Akustyka, którą się ustawia" },
    { p: "Projekt akustyki przygotowała nowojorska firma Artec Consultants, działająca dziś jako Arup. Salę można dostroić do rodzaju muzyki i wielkości zespołu." },
    { list: [
      "komory akustyczne wokół sali, na kilku poziomach, otwierane ruchomymi panelami",
      "osobno sterowane ekrany nad estradą i widownią, które odbijają dźwięk",
      "ruchome kotary, które go pochłaniają",
    ] },
    { p: "Sala jest też konstrukcyjnie oddzielona od reszty budynku. Masywne ściany i przerwy w konstrukcji chronią ją przed hałasem i drganiami z ulicy. Instalacje zaprojektowano tak, żeby pracowały poniżej progu słyszalności." },
    { img: { src: `${A}/nfm-sala-balkony.jpg`, w: 1920, h: 1317, alt: "Balkony Sali Głównej NFM wypełnione publicznością, podświetlone białe krawędzie", caption: `Balkony z publicznością. ${FOT}` } },
    { h: "Po drodze na salę: foyer" },
    { p: "Zanim wejdziesz na salę, przejdziesz przez foyer. Czarne wnętrze przecinają tu białe, faliste galerie i schody." },
    { img: { src: `${A}/nfm-foyer.jpg`, w: 1920, h: 1280, alt: "Foyer NFM: białe galerie po obu stronach, czarne ściany i schody pośrodku", caption: `Foyer NFM. ${FOT}` } },
    { p: "Przy wyborze miejsca warto spojrzeć na plan. Parter i amfiteatr są na wprost estrady, a z balkonów patrzy się na zespół z góry." },
    { img: { src: `${A}/nfm-sala-fotele.jpg`, w: 1920, h: 1280, alt: "Rzędy foteli ustawione łukiem na jednym z poziomów Sali Głównej NFM, obok ciemna ściana akustyczna", caption: `Rzędy foteli ułożone w łuk. ${FOT}` } },
    { h: "Jesse Cook w Sali Głównej" },
    { p: "Jesse Cook grał już w tej sali w listopadzie 2018 roku. Wraca w niedzielę 28 listopada 2027 roku, w dniu swoich 63. urodzin." },
    { list: [
      "niedziela 28 listopada 2027, godz. 19:00, wejście od 18:00",
      "Narodowe Forum Muzyki, Sala Główna, pl. Wolności 1, Wrocław",
      "bilety online na elfandango.pl, z wyborem miejsca. Sprzedaż ruszy wkrótce",
    ] },
  ],
};
