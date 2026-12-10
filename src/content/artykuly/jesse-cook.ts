import type { Draft } from ".";

const A = "/img/artykuly";
const SRC = {
  khaleej2025: { title: "Khaleej Times: „From composer to global guitar star: Jesse Cook reflects on his unlikely journey” (Haneen Dajani, 22.06.2025)", url: "https://www.khaleejtimes.com/entertainment/guitarist-jesse-cook-reflects-on-his-unlikely-journey" },
  wprost2010: { title: "Wprost: wywiad Macieja Kawińskiego z Jesse Cookiem (7.12.2010)", url: "https://www.wprost.pl/301689" },
  wiki: { title: "Wikipedia: Jesse Cook", url: "https://en.wikipedia.org/wiki/Jesse_Cook" },
  jc2009: { title: "jessecook.com: srebro w kategorii Flamenco w Players’ Choice Awards magazynu Acoustic Guitar", url: "https://jessecook.com/?p=18338" },
};

export const COOK_ARLES: Draft = {
  no: 2,
  slug: "jesse-cook-arles-gipsy-kings-nicolas-reyes-dziecinstwo",
  title: "Sąsiadem jego ojca był wokalista Gipsy Kings. Tak nastoletni Jesse Cook odkrył rumbę flamenca",
  seoTitle: "Jesse Cook, Arles i Gipsy Kings: skąd wzięła się jego rumba",
  lead: "Urodził się w Paryżu, dorastał w Toronto, a gitarowego bakcyla złapał w cygańskiej dzielnicy Arles – po sąsiedzku z Nicolasem Reyesem z Gipsy Kings. Przed koncertem Jessego Cooka we Wrocławiu przypominamy, jak zaczęła się jego droga do rumby flamenca.",
  city: "Wrocław", event: "jesse-cook-wroclaw-2027", cta: "Jesse Cook we Wrocławiu 28.11.2027 – plan sali",
  image: { src: `${A}/h-cook-zespol-16x9.jpg`, w: 1920, h: 1080, alt: "Jesse Cook siedzi na stołku z gitarą flamenco w świetle reflektorów, za nim muzycy zespołu ze skrzypcami i perkusjonaliami", caption: "Jesse Cook z zespołem na scenie. Fot. Jarek Pępkowski." },
  section: "Muzyka",
  keywords: ["Jesse Cook", "Gipsy Kings", "Nicolas Reyes", "Arles", "rumba flamenca", "Manitas de Plata", "gitara", "Wrocław", "NFM", "koncert 2027"],
  sources: [SRC.khaleej2025, SRC.wprost2010, SRC.wiki],
  body: [
    { p: "Jesse Cook przyszedł na świat 28 listopada 1964 r. w Paryżu. Jego ojciec John Cook był fotografem i filmowcem, a matka Heather Cook – reżyserką i producentką telewizyjną. Oboje są Kanadyjczykami. Pierwsze lata życia przyszły gitarzysta spędził w drodze między Paryżem, południem Francji i Barceloną, a potem zamieszkał z matką w Kanadzie. Tam zaczęła się muzyka – choć jej źródło było francuskie." },
    { h: "Płyty z Camargue i zabawkowa gitara" },
    { p: "W rozmowie z Khaleej Times w 2025 r. Cook opowiadał, że jego najwcześniejsze wspomnienia to domowy gramofon i płyty, które matka przywiozła z Francji. Wśród nich były nagrania Manitasa de Platy – gitarzysty z regionu Camargue. Kilkuletni Jesse słuchał ich bez końca i bawił się małą zabawkową gitarą. Matka znalazła mu nauczyciela, a ten grał flamenco. Pierwsze utwory, których się nauczył, były więc flamencowe." },
    { img: { src: `${A}/cook-portret-cz-b.jpg`, w: 1920, h: 1280, alt: "Czarno-biały portret Jessego Cooka z kręconymi włosami, w koszuli i krawacie, z gitarą klasyczną", caption: "Jesse Cook. Fot. materiały prasowe." } },
    { h: "Arles: cygańska dzielnica i Gipsy Kings za płotem" },
    { p: "Gdy Jesse był nastolatkiem, ojciec przeszedł na emeryturę i zamieszkał w Arles na południu Francji – w dzielnicy, którą Cook nazywa cygańską. Sąsiadem okazał się Nicolas Reyes, wokalista Gipsy Kings. Zespół powstał właśnie w Arles w 1979 r., a ojciec Nicolasa, José Reyes, grał wcześniej w duecie z Manitasem de Platą – tym samym, którego płyt mały Jesse słuchał w Kanadzie." },
    { p: "Cook podkreśla, że nie chodziło tylko o słynnych sąsiadów. Na ulicach dzieciaki grały cygańską rumbę, uderzając w gitarę jak perkusiści. W Kanadzie nie widział niczego podobnego. Organizatorzy jego koncertów w Polsce dodają w materiałach prasowych anegdotę: jako nastolatek jammował z Nicolasem Reyesem na dachu domu ojca." },
    { h: "Przerwa na koszykówkę" },
    { p: "Ta historia nie biegła prosto. Mając 13 lat, Cook rzucił gitarę. Czuł presję klasycznej nauki i konkursów, a w wywiadzie z 2025 r. przyznał, że wolał grać w koszykówkę. Wrócił, gdy kolega poprosił go o lekcje. Zobaczył, ile frajdy daje mu gitara, i zrozumiał, że granie może być przyjemnością." },
    { p: "Potem były poważne studia: Royal Conservatory of Music w Toronto i Berklee College of Music w Bostonie. Zanim został gwiazdą sceny, pracował jako kompozytor muzyki telewizyjnej. Debiutancki album „Tempest” nagrał sam, grając na wszystkich instrumentach. Zamówił 500 płyt i był pewien, że zostanie z nimi w domu. Nakład rozszedł się od razu, a dystrybutor domówił kolejne 2000 egzemplarzy." },
    { img: { src: `${A}/cook-2010-cajon.jpg`, w: 1920, h: 1277, alt: "Jesse Cook gra na gitarze, obok uśmiechnięty perkusista gra na cajonie, zielone światło sceny", caption: "Jesse Cook z perkusistą grającym na cajonie, 2010 r. Fot. Jarek Pępkowski." } },
    { h: "Rumba zamiast czystego flamenco" },
    { p: "To w Arles Cook usłyszał brzmienie, które stało się jego znakiem rozpoznawczym: rytmiczną rumbę flamenca, granie z energią perkusji i dużą swobodą. Później połączył ją z jazzem, muzyką Ameryki Łacińskiej, Bliskiego Wschodu i Afryki Północnej. Nagrał kilkanaście albumów, w 2001 r. dostał kanadyjską nagrodę Juno za płytę „Free Fall”, a jego utwory odtworzono w sieci setki milionów razy." },
    { h: "Urodziny we Wrocławiu" },
    { p: "Data wrocławskiego koncertu nie jest przypadkowa. 28 listopada 2027 r. Jesse Cook skończy 63 lata i ten wieczór spędzi na scenie Narodowego Forum Muzyki. W wywiadzie dla „Wprost” w 2010 r. wspominał, że przy każdej wizycie w Polsce świętował tu urodziny. Na obu wcześniejszych koncertach we Wrocławiu publiczność wstała i zaśpiewała mu „Sto lat” – po polsku, na melodię, której nie znał." },
    { list: [
      "Jesse Cook – Wrocław: niedziela, 28 listopada 2027, godz. 19:00, Narodowe Forum Muzyki, Sala Główna",
      "Jesse Cook – Warszawa: środa, 1 grudnia 2027, Filharmonia Narodowa",
      "Bilety wyłącznie online na bilety.elfandango.pl, z wyborem miejsca na planie sali",
    ] },
  ],
};

export const COOK_NIE_FLAMENCO: Draft = {
  no: 4,
  slug: "jesse-cook-nie-gram-flamenco-paco-de-lucia-rumba",
  title: "„Ja nie gram flamenco”. Czytelnicy uznali go za drugiego po Paco de Lucíi, a Jesse Cook odrzuca tę etykietę",
  seoTitle: "Jesse Cook: „Ja nie gram flamenco”. Co więc gra?",
  lead: "W plebiscycie magazynu Acoustic Guitar zajął drugie miejsce w kategorii flamenco – zaraz za legendarnym Paco de Lucíą. Sam Jesse Cook od lat powtarza, że gitarzystą flamenco nie jest. Wyjaśniamy, skąd ten paradoks i czego posłuchamy w 2027 r. we Wrocławiu i Warszawie.",
  section: "Muzyka",
  image: { src: `${A}/h-cook-2009-16x9.jpg`, w: 1920, h: 1080, alt: "Jesse Cook w kamizelce gra na gitarze klasycznej z wycięciem, w niebieskim świetle scenicznym", caption: "Jesse Cook na koncercie w 2009 r. Fot. M. Mikołajczyk." },
  keywords: ["Jesse Cook", "flamenco", "nuevo flamenco", "rumba flamenca", "Paco de Lucía", "Acoustic Guitar", "world music", "Ziryab", "koncert", "Wrocław", "Warszawa"],
  sources: [SRC.wprost2010, SRC.khaleej2025, SRC.jc2009, SRC.wiki],
  body: [
    { p: "W 2009 r. magazyn Acoustic Guitar ogłosił wyniki Players’ Choice Awards. Po raz pierwszy jego czytelnicy wybierali w nim także gitarzystów. W kategorii flamenco złoto zdobył Paco de Lucía, ojciec nowoczesnego flamenco. Srebro przypadło Kanadyjczykowi Jessemu Cookowi. Polscy organizatorzy jego koncertów chętnie przypominali ten wynik – a sam Cook od lat cierpliwie prostuje, że flamenco nie gra." },
    { h: "„Gram muzykę świata”" },
    { p: "Najdobitniej powiedział to w 2010 r. w rozmowie z „Wprost”, tuż przed koncertem w Warszawie. Zapytany o flamenco, odpowiedział: „Ja nie gram flamenco”. Dodał, że nie uważa się za gitarzystę flamenco, choć ten gatunek kocha. Zwrócił też uwagę, że nawet plakat jego warszawskiego koncertu przedstawiał go jako flamenkistę – a on gra po prostu muzykę świata." },
    { p: "Wyjaśniał, że jego styl miesza rumbę flamenca z brazylijską sambą, kolumbijską cumbią, kubańskim son oraz arabskimi melodiami i rytmami. Przyznawał też, że tradycyjni artyści flamenco nie przepadają za tym, co robi. Nigdy nie widział się w roli strażnika tradycji. Swoje podejście tłumaczył m.in. wielokulturowością Kanady, gdzie kultury się mieszają i tworzą coś nowego." },
    { img: { src: `${A}/cook-zespol-cz-b.jpg`, w: 1920, h: 1280, alt: "Czarno-białe zdjęcie: Jesse Cook gra na gitarze siedząc na stołku, z tyłu skrzypek, basista i perkusjonalista", caption: "Jesse Cook z zespołem: gitara, skrzypce, bas i perkusjonalia. Fot. Jarek Pępkowski." } },
    { h: "Czym różni się rumba od flamenco" },
    { p: "Flamenco to tradycja z Andaluzji, w której śpiew (cante), gitara (toque) i taniec (baile) układają się w ponad 50 form zwanych palos. Wiele z nich opiera się na złożonym, dwunastomiarowym cyklu rytmicznym – compás. Rumba flamenca należy do palos „ida y vuelta”, czyli form, które wróciły do Hiszpanii z Ameryki Łacińskiej, przede wszystkim z Kuby. Ma prostszy, parzysty puls i taneczny charakter." },
    { p: "To właśnie rumba – w wersji katalońskiej i cygańskiej, takiej, jaką grali Gipsy Kings – stała się podstawą stylu Cooka. Paco de Lucía też ją znał: jego „Entre dos aguas” z lat 70. to rumba, która stała się przebojem. Cook poszedł jednak znacznie dalej, dodając skrzypce, bas, instrumenty perkusyjne z całego świata i elektronikę." },
    { h: "Bliski Wschód w DNA flamenco" },
    { p: "W 2025 r., po koncertach w Dubaju i Abu Zabi, Cook mówił Khaleej Times, że jego muzyka to raczej fuzja niż flamenco. Uważa się jednak za część flamencowej diaspory i wierzy, że muzyka musi się zmieniać, żeby żyć. Przypominał, że muzyka Bliskiego Wschodu tkwi w DNA flamenco. Przykładem jest Ziryab – muzyk z IX wieku, który przeniósł się z Bagdadu do Andaluzji i wpłynął na tamtejszą muzykę, modę i obyczaje." },
    { p: "Dodał też, że hiszpańskie media zaczęły nazywać go ważną postacią flamenco. Jak widać, etykiety zmieniają się szybciej niż muzyka." },
    { img: { src: `${A}/nfm-2018-perkusja.jpg`, w: 1000, h: 667, alt: "Dwóch perkusistów zespołu Jessego Cooka za zestawem perkusyjnym, kongami i cajonem na scenie NFM", caption: "Sekcja rytmiczna zespołu Jessego Cooka w Narodowym Forum Muzyki, 2018 r. Fot. Jarek Pępkowski." } },
    { h: "A gdzie posłuchać prawdziwego flamenco?" },
    { p: "Kto po koncercie Cooka zechce poznać flamenco w tradycyjnym wydaniu, nie musi jechać do Sewilli. We Wrocławiu od 2021 r. działa Fandango Polska – organizator Festiwalu Flamenco Miasto Krasnali i comiesięcznych Wieczorów Flamenco, na których śpiew, gitara i taniec spotykają się na żywo." },
    { h: "Jesse Cook w Polsce w 2027 roku" },
    { list: [
      "Wrocław: niedziela, 28 listopada 2027, godz. 19:00 – Narodowe Forum Muzyki (w 63. urodziny artysty)",
      "Warszawa: środa, 1 grudnia 2027 – Filharmonia Narodowa",
      "Bilety wyłącznie online na bilety.elfandango.pl, z wyborem miejsca – sprzedaż ruszy wkrótce",
    ] },
  ],
};
