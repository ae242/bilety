import type { Draft } from ".";

const A = "/img/artykuly";
const INFO = [
  "Wrocław: niedziela 28 listopada 2027, godz. 19:00, Narodowe Forum Muzyki, Sala Główna",
  "Warszawa: środa 1 grudnia 2027, Filharmonia Narodowa",
  "Bilety tylko online na elfandango.pl, z wyborem miejsca. Sprzedaż ruszy wkrótce",
];
const SRC = {
  khaleej2025: { title: "Khaleej Times: „From composer to global guitar star: Jesse Cook reflects on his unlikely journey” (Haneen Dajani, 22.06.2025)", url: "https://www.khaleejtimes.com/entertainment/guitarist-jesse-cook-reflects-on-his-unlikely-journey" },
  wprost2010: { title: "Wprost: wywiad Macieja Kawińskiego z Jesse Cookiem (7.12.2010)", url: "https://www.wprost.pl/301689" },
  wiki: { title: "Wikipedia: Jesse Cook", url: "https://en.wikipedia.org/wiki/Jesse_Cook" },
  jc2009: { title: "jessecook.com: srebro w kategorii Flamenco w Players’ Choice Awards magazynu Acoustic Guitar", url: "https://jessecook.com/?p=18338" },
};

export const COOK_ARLES: Draft = {
  no: 2,
  updated: "2026-12-26T10:10:00+01:00",
  home: "fandango",
  slug: "jesse-cook-arles-gipsy-kings-nicolas-reyes-dziecinstwo",
  title: "Sąsiadem ojca Jessego Cooka był wokalista Gipsy Kings. Tak w Arles zaczęła się jego rumba",
  seoTitle: "Jesse Cook, Arles i Gipsy Kings: skąd wzięła się jego rumba",
  lead: "Urodził się w Paryżu, wychował w Toronto, ale gitarowego bakcyla złapał na południu Francji, w cygańskiej dzielnicy Arles. Mieszkał tam Nicolas Reyes z Gipsy Kings.",
  city: "Wrocław", event: "jesse-cook-wroclaw-2027", cta: "Jesse Cook we Wrocławiu 28.11.2027 – plan sali",
  image: { src: `${A}/h-cook-zespol-16x9.jpg`, w: 1920, h: 1080, alt: "Jesse Cook siedzi na stołku z gitarą flamenco w świetle reflektorów, za nim muzycy zespołu ze skrzypcami i perkusjonaliami", caption: "Jesse Cook z zespołem na scenie. Fot. Jarek Pępkowski." },
  section: "Muzyka",
  keywords: ["Jesse Cook", "Gipsy Kings", "Nicolas Reyes", "Arles", "rumba flamenca", "Manitas de Plata", "gitara", "Wrocław", "NFM", "koncert 2027"],
  sources: [SRC.khaleej2025, SRC.wprost2010, SRC.wiki],
  body: [
    { p: "Jesse Cook urodził się 28 listopada 1964 roku w Paryżu. Ojciec, John Cook, był fotografem i filmowcem, matka, Heather Cook, reżyserką i producentką telewizyjną. Oboje są Kanadyjczykami. Pierwsze lata syn spędził w podróży między Paryżem, południem Francji i Barceloną. Potem zamieszkał z matką w Kanadzie i tam zaczął grać." },
    { h: "Płyty Manitasa de Platy" },
    { p: "W 2025 roku Cook opowiadał dubajskiemu dziennikowi Khaleej Times, że jego pierwsze wspomnienia to gramofon i płyty, które matka przywiozła z Francji. Wśród nich były nagrania Manitasa de Platy, gitarzysty z Camargue. Kilkuletni Jesse puszczał je w kółko i grał na zabawkowej gitarze. Matka znalazła mu nauczyciela, który okazał się gitarzystą flamenco. Pierwsze utwory, jakich Jesse się nauczył, były więc flamencowe." },
    { img: { src: `${A}/cook-portret-cz-b.jpg`, w: 1920, h: 1280, alt: "Czarno-biały portret Jessego Cooka z kręconymi włosami, w koszuli i krawacie, z gitarą klasyczną", caption: "Jesse Cook. Fot. materiały prasowe." } },
    { h: "Arles i sąsiad z Gipsy Kings" },
    { p: "Kiedy Jesse był nastolatkiem, ojciec przeszedł na emeryturę i przeprowadził się do Arles, do dzielnicy, którą Cook nazywa cygańską. Mieszkał tam Nicolas Reyes, wokalista Gipsy Kings. Zespół założono w Arles w 1979 roku. Ojciec Nicolasa, José Reyes, grał wcześniej w duecie z Manitasem de Platą, czyli z tym samym gitarzystą, którego płyt Jesse słuchał jako dziecko w Kanadzie." },
    { p: "Cook mówi, że ważniejsi od słynnego sąsiada byli chłopcy z ulicy. Grali cygańską rumbę i uderzali w gitarę jak w bęben. W Kanadzie nikt tak nie grał. Polscy organizatorzy jego koncertów przytaczają w materiałach prasowych jeszcze jedną historię: jako nastolatek Jesse grał z Nicolasem Reyesem na dachu domu ojca." },
    { h: "Przerwa na koszykówkę" },
    { p: "Gdy miał 13 lat, rzucił gitarę. Nauka klasyki i konkursy zaczęły mu ciążyć. W wywiadzie z 2025 roku przyznał, że wolał wtedy koszykówkę. Do gitary wrócił, kiedy kolega poprosił go o lekcje. Przypomniał sobie, ile radości daje mu granie." },
    { p: "Potem studiował w Royal Conservatory of Music w Toronto i w Berklee College of Music w Bostonie. Pracował jako kompozytor dla telewizji. Debiutancki album „Tempest” nagrał w pojedynkę, na wszystkich instrumentach. Zamówił 500 płyt i był pewien, że większość zostanie mu w domu. Rozeszły się od razu, a dystrybutor zamówił kolejne 2000." },
    { img: { src: `${A}/cook-2010-cajon.jpg`, w: 1920, h: 1277, alt: "Jesse Cook gra na gitarze, obok uśmiechnięty perkusista gra na cajonie, zielone światło sceny", caption: "Jesse Cook z perkusistą grającym na cajonie, 2010 r. Fot. Jarek Pępkowski." } },
    { h: "Od rumby do muzyki świata" },
    { p: "Rytmiczną rumbę z Arles słychać u Cooka do dziś. Z czasem dołożył do niej jazz, muzykę Ameryki Łacińskiej, Bliskiego Wschodu i Afryki Północnej. Nagrał kilkanaście albumów, w 2001 roku dostał kanadyjską nagrodę Juno za płytę „Free Fall”, a jego utwory odtworzono w sieci setki milionów razy." },
    { h: "Urodziny we Wrocławiu" },
    { p: "28 listopada 2027 roku Cook skończy 63 lata i ten wieczór spędzi na scenie Narodowego Forum Muzyki. W grudniu 2010 roku mówił tygodnikowi „Wprost”, że przy każdej dotychczasowej wizycie w Polsce obchodził tu urodziny. Wspominał też, że po obu wrocławskich koncertach, które miał wtedy za sobą, publiczność wstała i zaśpiewała mu „Sto lat”. Tej melodii wcześniej nie znał. Do Wrocławia wracał potem jeszcze w 2014 i 2018 roku." },
    { list: INFO },
  ],
};

export const COOK_NIE_FLAMENCO: Draft = {
  no: 4,
  updated: "2026-12-26T10:10:00+01:00",
  home: "fandango",
  slug: "jesse-cook-nie-gram-flamenco-paco-de-lucia-rumba",
  title: "„Ja nie gram flamenco”. Dlaczego Jesse Cook odrzuca etykietę, którą przykleili mu czytelnicy",
  seoTitle: "Jesse Cook: „Ja nie gram flamenco”. Co więc gra?",
  lead: "W plebiscycie magazynu Acoustic Guitar zajął drugie miejsce w kategorii flamenco, zaraz za Paco de Lucíą. Sam Jesse Cook od lat tłumaczy, że gitarzystą flamenco nie jest.",
  section: "Muzyka",
  image: { src: `${A}/h-cook-2009-16x9.jpg`, w: 1920, h: 1080, alt: "Jesse Cook w kamizelce gra na gitarze klasycznej z wycięciem, w niebieskim świetle scenicznym", caption: "Jesse Cook na koncercie w 2009 r. Fot. M. Mikołajczyk." },
  keywords: ["Jesse Cook", "flamenco", "nuevo flamenco", "rumba flamenca", "Paco de Lucía", "Acoustic Guitar", "world music", "Ziryab", "koncert", "Wrocław", "Warszawa"],
  sources: [SRC.wprost2010, SRC.khaleej2025, SRC.jc2009, SRC.wiki],
  body: [
    { p: "W 2009 roku magazyn Acoustic Guitar ogłosił wyniki Players’ Choice Awards. Czytelnicy po raz pierwszy głosowali w nich także na gitarzystów. W kategorii flamenco wygrał Paco de Lucía. Drugie miejsce zajął Kanadyjczyk Jesse Cook. Polscy organizatorzy jego koncertów chętnie przypominali ten wynik. Sam Cook od lat cierpliwie go prostuje." },
    { h: "„Gram muzykę świata”" },
    { p: "Najprościej powiedział to w 2010 roku w rozmowie z „Wprost”, przed koncertem w Warszawie: „Ja nie gram flamenco”. Dodał, że kocha flamenco, ale nie uważa się za flamenkistę. Przy okazji zauważył, że plakat warszawskiego koncertu i tak przedstawiał go jako gitarzystę flamenco." },
    { p: "Swój styl opisywał jako mieszankę rumby flamenca z brazylijską sambą, kolumbijską cumbią, kubańskim son i arabskimi melodiami. Przyznawał, że tradycyjni artyści flamenco nie przepadają za tym, co robi. Nigdy nie chciał pilnować tradycji. Tłumaczył to wielokulturowością Kanady, gdzie kultury ciągle się mieszają." },
    { img: { src: `${A}/cook-zespol-cz-b.jpg`, w: 1920, h: 1280, alt: "Czarno-białe zdjęcie: Jesse Cook gra na gitarze siedząc na stołku, z tyłu skrzypek, basista i perkusjonalista", caption: "Jesse Cook z zespołem: gitara, skrzypce, bas i perkusjonalia. Fot. Jarek Pępkowski." } },
    { h: "Rumba a flamenco" },
    { p: "Flamenco pochodzi z Andaluzji. Składa się na nie śpiew (cante), gitara (toque) i taniec (baile), a muzycy dzielą je na ponad 50 form zwanych palos. Wiele z nich opiera się na dwunastomiarowym cyklu rytmicznym, czyli compás. Rumba flamenca należy do grupy „ida y vuelta”. To formy, które wróciły do Hiszpanii z Ameryki Łacińskiej, głównie z Kuby. Puls ma prostszy, parzysty, i łatwiej przy niej tańczyć." },
    { p: "Właśnie rumba, zwłaszcza w wersji katalońskiej i cygańskiej, którą rozsławili Gipsy Kings, stała się podstawą stylu Cooka. Paco de Lucía też ją grał. Jego „Entre dos aguas” z lat 70. to rumba i był to przebój. Cook dołożył do niej skrzypce, bas, perkusjonalia z różnych stron świata i elektronikę." },
    { h: "Bliski Wschód we flamenco" },
    { p: "W 2025 roku, po koncertach w Dubaju i Abu Zabi, Cook powiedział Khaleej Times, że jego muzyka to raczej fuzja niż flamenco. Uważa się jednak za część flamencowej diaspory i sądzi, że muzyka musi się zmieniać, żeby żyć. Przypomniał też postać Ziryaba, muzyka z IX wieku, który przeniósł się z Bagdadu do Andaluzji. Wpłynął na tamtejszą muzykę, modę i obyczaje. Według Cooka ślady Bliskiego Wschodu słychać we flamenco do dziś." },
    { p: "Dodał, że hiszpańskie media zaczęły nazywać go ważną postacią flamenco." },
    { img: { src: `${A}/nfm-2018-perkusja.jpg`, w: 1000, h: 667, alt: "Dwóch perkusistów zespołu Jessego Cooka za zestawem perkusyjnym, kongami i cajonem na scenie NFM", caption: "Sekcja rytmiczna zespołu Jessego Cooka w Narodowym Forum Muzyki, 2018 r. Fot. Jarek Pępkowski." } },
    { h: "Tradycyjne flamenco we Wrocławiu" },
    { p: "Kto po koncercie Cooka będzie chciał usłyszeć flamenco w tradycyjnej formie, nie musi jechać do Sewilli. Od 2021 roku działa we Wrocławiu Fandango Polska. Organizuje Festiwal Flamenco Miasto Krasnali i co miesiąc Wieczory Flamenco ze śpiewem, gitarą i tańcem na żywo." },
    { h: "Jesse Cook w Polsce w 2027 roku" },
    { list: INFO },
  ],
};
