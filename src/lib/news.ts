/**
 * Aktualności i komunikaty – treści dla czytelników, lokalnych mediów, Google News i asystentów AI.
 * Blok: { h: nagłówek } albo { p: akapit } albo { list: punkty }. Daty w strefie polskiej.
 */
export type Block = { h: string } | { p: string } | { list: string[] } | { img: ArticleImage }
  | { video: { id: string; title: string } } | { promo: { text: string; href: string; label: string } };
export type Article = {
  slug: string; title: string; /** Krótszy tytuł do wyników Google (do ~60 znaków), gdy title jest dłuższy. */ seoTitle?: string; lead: string; published: string; updated?: string;
  city?: "Wrocław" | "Warszawa"; /** slug wydarzenia, którego dotyczy artykuł (przycisk „Bilety”) */ event?: string;
  /** artysta (dane schema.org „about”); domyślnie Jesse Cook */ artist?: "jesse-cook" | "restecki";
  /** zdjęcie artykułu 16:9 (domyślnie Jesse Cook) */ image?: ArticleImage; /** tekst przycisku do biletów */ cta?: string;
  section: "Zapowiedzi" | "Poradnik widza" | "Muzyka"; keywords: string[]; body: Block[];
  /** slug autora z PEOPLE (lib/org); domyślnie Katarzyna Krzysztyniak; TEAM = tekst zespołowy */ author?: string;
  /** gdzie jest wersja kanoniczna: bilety.elfandango.pl (domyślnie) albo elfandango.pl */ home?: "bilety" | "fandango";
  /** bez ramki „Bilety – stan na dziś” (np. recenzja płyty) */ noTickets?: boolean;
  /** własne przyciski pod artykułem (zamiast domyślnych) */ ctaLinks?: { href: string; label: string }[];
  /** źródła (wywiady, artykuły), z których pochodzą cytaty i fakty */ sources?: { title: string; url: string }[];
};
export type ArticleImage = { src: string; w: number; h: number; alt: string; caption: string };
/** Autor tekstów podpisanych przez cały zespół (bez strony autora). */
export const TEAM = "zespol";
export const DEFAULT_ARTICLE_IMAGE: ArticleImage = { src: "/img/jesse-cook-16x9.jpg", w: 1920, h: 1080, alt: "Jesse Cook z gitarą flamenco", caption: "Jesse Cook. Fot. materiały prasowe artysty." };
export const articleImage = (a: Article) => a.image ?? DEFAULT_ARTICLE_IMAGE;

export const ARTICLES: Article[] = [
  {
    slug: "sylwester-z-fandango-playlista",
    title: "Sylwester z Fandango: playlista na najdłuższą noc roku",
    seoTitle: "Sylwester z Fandango: playlista rumby, flamenco i salsy",
    lead: "Rumba, flamenco, salsa i kubańskie rytmy. Borja Soto ułożył dla Was playlistę na sylwestrową noc i na cały karnawał. Po polsku i po hiszpańsku.",
    published: "2027-01-01T13:20:00+01:00",
    home: "fandango", author: TEAM, noTickets: true,
    image: { src: "/img/artykuly/sylwester-2026-playlista.jpg", w: 1920, h: 1080, alt: "Płyta winylowa jak zegar za pięć dwunasta, z dwunastoma winogronami i napisem Sylwester z Fandango", caption: "Dwanaście winogron na dwanaście uderzeń zegara. Grafika: Fandango Polska." },
    section: "Muzyka",
    keywords: ["sylwester", "playlista", "rumba", "flamenco", "salsa", "Nochevieja", "Spotify"],
    ctaLinks: [{ href: "/bilety", label: "Nasze koncerty" }],
    body: [
      { p: "O północy w Hiszpanii nikt nic nie mówi, bo wszyscy mają pełne usta. Zegar na madryckiej Puerta del Sol bije dwanaście razy i na każde uderzenie trzeba zjeść jedno winogrono. Kto zdąży, ma zapewnione szczęście na cały rok. Kto nie zdąży, przynajmniej się pośmieje." },
      { p: "A potem przychodzi to, co najlepsze: muzyka." },
      { p: "Playlistę na tę noc ułożył dla Was Borja Soto, śpiewak flamenco z Sewilli i dyrektor artystyczny naszego festiwalu. Nie ma tu hitów z sylwestra w telewizji. To raczej muzyka z domówki u przyjaciół, na której ktoś w końcu odsuwa stół." },
      { promo: { text: "Włączcie playlistę i czytajcie dalej.", href: "https://open.spotify.com/playlist/0OqwzSMP7mAUxYF8bTAGFj", label: "Posłuchaj na Spotify" } },
      { h: "Na rozgrzewkę: rumba" },
      { p: "Jeśli z całego flamenco macie dziś zapamiętać tylko jedno słowo, niech to będzie rumba. Jest lekka, sama prosi do tańca i nie trzeba znać żadnych kroków." },
      { p: "Zacznijcie od Ketamy i „No estamos locos”. Refren mówi mniej więcej tyle: nie jesteśmy wariatami, po prostu dobrze wiemy, czego chcemy. W połowie lat 90. śpiewała to cała Hiszpania. Ta sama grupa ma też „Vengo de borrachera”, czyli w wolnym tłumaczeniu „wracam z imprezy na rauszu”. Tytuł w sam raz na pierwszy dzień stycznia." },
      { p: "Jest też „Achilipú”, wielki przebój Dolores Vargas „La Terremoto” i klasyk rumby katalońskiej, tutaj w wykonaniu Yumiband. Głębi w tekście nie szukajcie. Wystarczy śpiewać „achilipú” i klaskać." },
      { h: "Flamenco, które wyszło na parkiet" },
      { p: "María Terremoto pochodzi z jednej z wielkich rodzin flamenco z Jerez: jej dziadkiem był Terremoto de Jerez, a ojcem Fernando Terremoto. W utworze „Miraíta” słychać, że tradycja wcale nie musi stać w gablocie. Podtytuł mówi wszystko: „Rumba, Libertad”, czyli „Rumba, Wolność”." },
      { p: "Niña Pastori śpiewa z kolei „Burbujas de amor” Juana Luisa Guerry z Dominikany. Oryginał to bachata, ale Niña robi z niej coś zupełnie swojego. Dobry moment, żeby poprosić kogoś do tańca." },
      { p: "Swoje dorzuca La Barbería del Sur, zespół, który od lat 90. miesza flamenco z jazzem, popem i funkiem. U nas gra „Túmbala si puedes”." },
      { h: "Za ocean: salsa i Kuba" },
      { p: "W pewnym momencie wieczoru ta playlista wsiada na statek i płynie na Karaiby." },
      { p: "Za przewodnika mamy Diega El Cigalę. Na płycie „Indestructible” z 2016 roku ten śpiewak flamenco złożył hołd salsie. Nagrywał ją między innymi w Cali, San Juan, Hawanie i Nowym Jorku, a gitary, palmas i cajón dograł już w Jerez. Opowiadał, że salsa towarzyszy mu od dziecka, bo ojciec przywoził płyty z Ameryki Łacińskiej, a w domu grało El Gran Combo de Puerto Rico. Ich też tu usłyszycie, w utworze „La Muerte”. Tytułem („Śmierć”) się nie przejmujcie, przy tej orkiestrze nogi same ruszają." },
      { img: { src: "/img/artykuly/cigala-portret-scena.jpg", w: 1600, h: 1067, alt: "Diego El Cigala śpiewa na siedząco przy mikrofonie, za nim pianista przy fortepianie", caption: "Diego El Cigala na scenie. Fot. Sławek Przerwa." } },
      { p: "Dalej Hawana. Buena Vista Social Club śpiewa „El cuarto de Tula”: Tula zasnęła, nie zgasiła świecy i pali się jej pokój. Dorosłym nie trzeba tłumaczyć, że nie chodzi tylko o świecę. Zaraz obok Orishas i „C.U.B.A.”, hip-hop z hawańskim sercem, w którym wraca melodia „Chan Chan” Compaya Segundo. Dwa pokolenia, jedna wyspa." },
      { p: "„Vivir mi vida” Marca Anthony’ego zna chyba każdy. Nie wszyscy wiedzą, że to salsowa wersja „C’est la vie” Khaleda, piosenkarza z Algierii. Piosenka o tym, żeby się śmiać i żyć po swojemu, przeszła przez trzy języki i nic na tym nie straciła." },
      { img: { src: "/img/artykuly/cigala-nfm-scena.jpg", w: 1600, h: 1067, alt: "Diego El Cigala i pianista w kręgach światła na ciemnej scenie, przed nimi publiczność", caption: "Głos, fortepian i dwa kręgi światła. Fot. Sławek Przerwa." } },
      { h: "Po północy: głośniej" },
      { p: "Winogrona zjedzone? To wchodzą Los Yakis, Big Lois, Nyno Vargas, Omar Montes i Canelita. Dzisiejsza rumba, chwilami mocno klubowa. „Saca la botella” znaczy „wyciągnij butelkę” i chyba nie wymaga komentarza." },
      { h: "Jak słuchać" },
      { list: [
        "Do kolacji: ciszej, po kolei, od rumby.",
        "O północy: pauza. Dwanaście winogron, dwanaście uderzeń i żadnego oszukiwania.",
        "Po północy: głośniej i losowo.",
        "Do tańca: kroków znać nie musicie. W rumbie i tak liczą się dłonie, biodra i dobry humor.",
      ] },
      { p: "A jeśli czytacie to już po sylwestrze, nic straconego. Zaczął się karnawał i ta playlista zagra równie dobrze." },
      { p: "Szczęśliwego Nowego Roku! ¡Feliz Año Nuevo! Zespół Fandango Polska" },
      { h: "Nochevieja con Fandango: una playlist para la noche más larga del año" },
      { p: "A medianoche, en España no habla nadie: todos tienen la boca llena. El reloj de la Puerta del Sol da doce campanadas y con cada una hay que comerse una uva. Quien lo consigue tendrá suerte todo el año. Quien no, al menos se echa unas risas." },
      { p: "Y después llega lo mejor: la música." },
      { p: "Borja Soto, cantaor sevillano y director artístico de nuestro festival, os ha preparado una playlist para esta noche. No es la lista de éxitos de la tele, sino la música de una fiesta en casa de unos amigos, de esas en las que alguien acaba apartando la mesa." },
      { h: "Para entrar en calor: rumba" },
      { p: "Si hoy os quedáis con una sola palabra del flamenco, que sea rumba. Es ligera, se baila sola y no hace falta saberse los pasos." },
      { p: "Empezad por Ketama y «No estamos locos»: a mediados de los noventa la cantaba toda España. Del mismo grupo es «Vengo de borrachera», un título perfecto para el uno de enero. Y no falta «Achilipú», el gran éxito de Dolores Vargas «La Terremoto» y un clásico de la rumba catalana, aquí en versión de Yumiband. No busquéis profundidad en la letra: basta con cantar y dar palmas." },
      { h: "El flamenco que salió a la pista" },
      { p: "María Terremoto viene de una de las grandes sagas flamencas de Jerez: es nieta de Terremoto de Jerez e hija de Fernando Terremoto. En «Miraíta» se nota que la tradición no tiene por qué vivir en una vitrina. El subtítulo lo dice todo: «Rumba, Libertad»." },
      { p: "Niña Pastori canta «Burbujas de amor», del dominicano Juan Luis Guerra. El original es una bachata y ella se la lleva a su terreno. Buen momento para sacar a alguien a bailar. Y La Barbería del Sur, que desde los noventa mezcla el flamenco con el jazz, el pop y el funk, pone «Túmbala si puedes»." },
      { h: "Al otro lado del océano: salsa y Cuba" },
      { p: "En algún momento de la noche, la playlist se sube a un barco rumbo al Caribe. El guía es Diego El Cigala, que en «Indestructible» (2016) rinde homenaje a la salsa. Grabó en Cali, San Juan, La Habana y Nueva York, entre otras ciudades, y lo remató en Jerez con guitarras, palmas y cajón. Ha contado que la salsa le acompaña desde niño, porque su padre traía discos de Latinoamérica y en casa sonaba El Gran Combo de Puerto Rico. A ellos también los escucharéis, con «La Muerte». Que no os asuste el título: con esa orquesta los pies van solos." },
      { p: "Luego llega La Habana. Buena Vista Social Club canta «El cuarto de Tula»: Tula se quedó dormida, no apagó la vela y se le quema el cuarto. A los adultos no hace falta explicarles que no va solo de una vela. Al lado están Orishas y «C.U.B.A.», hip hop con corazón habanero en el que vuelve la melodía del «Chan Chan» de Compay Segundo. Dos generaciones, una isla." },
      { p: "«Vivir mi vida», de Marc Anthony, la conoce casi todo el mundo. No tantos saben que es la versión salsera de «C’est la vie», del argelino Khaled." },
      { h: "Después de las doce: más volumen" },
      { p: "Con las uvas ya comidas, entran Los Yakis, Big Lois, Nyno Vargas, Omar Montes y Canelita. Rumba de hoy, a ratos muy de club. «Saca la botella» no necesita explicación." },
      { h: "Cómo escucharla" },
      { list: [
        "En la cena: bajito y en orden, empezando por la rumba.",
        "A medianoche: pausa. Doce uvas, doce campanadas y sin trampas.",
        "Después: más volumen y en modo aleatorio.",
        "Para bailar: no hace falta saberse los pasos. Bastan las manos, las caderas y el buen humor.",
      ] },
      { p: "Y si leéis esto ya en enero, no pasa nada: empieza el carnaval y la playlist suena igual de bien. ¡Feliz Año Nuevo! Szczęśliwego Nowego Roku! El equipo de Fandango Polska" },
    ],
  },
  {
    slug: "piotr-restecki-ritual-koncert-mleczarnia-wroclaw",
    title: "Piotr „Restek” Restecki zagra „Ritual” w Mleczarni. Gitara harfowa i handpan 21 lutego we Wrocławiu",
    seoTitle: "Piotr Restecki – Ritual: koncert w Mleczarni 21.02.2027",
    lead: "W niedzielę 21 lutego 2027 o godz. 18:00 Klubokawiarnia Mleczarnia zamieni się w salę solowego koncertu, który brzmi jak cały zespół. Piotr „Restek” Restecki – gitarzysta fingerstyle, multiinstrumentalista i kompozytor – zagra na gitarze akustycznej, gitarze harfowej i handpanie.",
    published: "2026-12-10T06:10:00+01:00",
    city: "Wrocław", event: "piotr-restecki-wroclaw-2027", artist: "restecki",
    image: { src: "/img/restecki/restecki-ritual-16x9.jpg", w: 1600, h: 900, alt: "Piotr Restecki gra na gitarze harfowej na scenie w turkusowym świetle", caption: "Piotr „Restek” Restecki z gitarą harfową. Fot. materiały prasowe artysty." },
    cta: "Bilety – Piotr Restecki, 21.02, Mleczarnia",
    section: "Zapowiedzi",
    keywords: ["Piotr Restecki", "Restek", "Ritual", "koncert", "Wrocław", "Mleczarnia", "fingerstyle", "gitara harfowa", "handpan", "luty 2027"],
    body: [
      { p: "Jeden muzyk, kilka instrumentów i brzmienie, które łatwo pomylić z zespołem. Tak w skrócie można opisać koncerty Piotra „Restka” Resteckiego. W jego rękach gitara akustyczna jednocześnie prowadzi melodię, gra partię basu i wybija perkusyjny rytm – technika fingerstyle pozwala połączyć te trzy role w jednej partii." },
      { img: { src: "/img/restecki/art-fingerstyle.jpg", w: 1600, h: 1067, alt: "Piotr Restecki gra fingerstyle na gitarze akustycznej na ciemnej scenie", caption: "Fingerstyle: melodia, bas i rytm grane jednocześnie na jednej gitarze. Fot. materiały prasowe artysty." } },
      { p: "Program „Ritual”, który Restecki pokaże 21 lutego w Klubokawiarni Mleczarnia przy ul. Pawła Włodkowica 5, to podróż od gęstych, rytmicznych utworów po fragmenty, w których pojedyncze dźwięki mają czas wybrzmieć. Coraz częściej słychać w nich inspiracje kulturami Wschodu i muzyką medytacyjną." },
      { img: { src: "/img/restecki/art-mleczarnia-scena.jpg", w: 1365, h: 1706, alt: "Piotr Restecki z gitarą na scenie Klubokawiarni Mleczarnia we Wrocławiu, nad sceną szyld Mleczarnia", caption: "Scena Klubokawiarni Mleczarnia przy ul. Włodkowica we Wrocławiu. Fot. materiały prasowe artysty." } },
      { h: "Gitara harfowa, handpan i głos" },
      { p: "Obok gitary akustycznej na scenie pojawi się gitara harfowa – instrument z dodatkowym gryfem i strunami basowymi, który od niedawna poszerza paletę brzmień Restka. Usłyszymy też handpan, czyli stalowy instrument o ciepłym, dzwonowym brzmieniu, a w niektórych utworach artysta sięgnie po własny głos. Kameralna sala Mleczarni pozwoli zobaczyć z bliska, jak pod palcami jednego muzyka powstają kolejne warstwy utworu." },
      { img: { src: "/img/restecki/art-handpan.jpg", w: 1600, h: 1218, alt: "Piotr Restecki gra na handpanie podczas plenerowego koncertu", caption: "Handpan – stalowy instrument o dzwonowym brzmieniu. Fot. Michał Leszczyński." } },
      { h: "Kim jest Piotr Restecki" },
      { p: "Restek dzielił scenę m.in. z Tommym Emmanuelem, Jesse Cookiem, Prestonem Reedem i Jonem Gommem. Szerszej publiczności dał się poznać jako finalista pierwszej edycji programu „Must Be the Music. Tylko muzyka” w 2011 roku. Kilkukrotnie występował w ramach Gitarowego Rekordu Świata, a w 2016 roku zasiadał w jury międzynarodowego konkursu Guitar Masters we Wrocławiu w kategorii fingerstyle i zagrał na jego gali finałowej." },
      { img: { src: "/img/restecki/art-gitara-harfowa-scena.jpg", w: 1600, h: 1066, alt: "Piotr Restecki gra na gitarze harfowej na kameralnej scenie z kamienną ścianą", caption: "Gitara harfowa z dodatkowym gryfem i strunami basowymi. Fot. foto@sznajder.org." } },
      { p: "Przed koncertem warto posłuchać nagrań „The Ritual – handpan i gitara harfowa” oraz „Notturno Con Fuoco” – linki do nich są na stronie koncertu." },
      { h: "Najważniejsze informacje" },
      { list: [
        "Kiedy: niedziela, 21 lutego 2027, godz. 18:00",
        "Gdzie: Klubokawiarnia Mleczarnia, ul. Pawła Włodkowica 5, Wrocław",
        "Bilety nienumerowane: 79 zł w przedsprzedaży online, 90 zł w dniu koncertu przy wejściu",
        "Przedsprzedaż online potrwa do końca 20 lutego; bilety także w Biletynie i Kupbilecik",
        "Informacje i zamówienia grupowe: bilety@elfandango.pl",
      ] },
    ],
  },
  {
    slug: "jesse-cook-koncerty-w-polsce-2027-wroclaw-warszawa",
    title: "Jesse Cook wraca do Polski: koncerty we Wrocławiu 28 listopada i w Warszawie 1 grudnia 2027",
    seoTitle: "Jesse Cook wraca do Polski: Wrocław 28.11 i Warszawa 1.12.2027",
    lead: "Kanadyjski mistrz nuevo flamenco, laureat nagrody Juno, zagra w Narodowym Forum Muzyki we Wrocławiu i w Filharmonii Narodowej w Warszawie. Sprzedaż biletów z wyborem miejsca ruszy wkrótce online.",
    published: "2026-12-08T22:30:00+01:00",
    updated: "2026-12-09T09:45:00+01:00",
    section: "Zapowiedzi",
    keywords: ["Jesse Cook", "koncert", "Wrocław", "Warszawa", "NFM", "Filharmonia Narodowa", "2027"],
    body: [
      { p: "Jesse Cook, jeden z najbardziej rozpoznawalnych gitarzystów nuevo flamenco na świecie, przyjedzie do Polski na dwa koncerty pod koniec 2027 roku. W niedzielę 28 listopada zagra w Sali Głównej Narodowego Forum Muzyki we Wrocławiu, a w środę 1 grudnia – w Sali Koncertowej Filharmonii Narodowej w Warszawie." },
      { p: "Organizatorem koncertów jest Fandango Polska. Sprzedaż biletów ruszy wkrótce – wyłącznie online na bilety.elfandango.pl, z wyborem konkretnego miejsca na interaktywnym planie sali, także na telefonie. Ceny ogłosimy wraz ze startem sprzedaży; będą zależeć od strefy na sali. Bilet w formie PDF z kodem QR przyjdzie e-mailem." },
      { h: "Kim jest Jesse Cook" },
      { p: "Urodzony w Paryżu w kanadyjskiej rodzinie i wychowany w Toronto gitarzysta łączy hiszpańską gitarę i rumbę flamenca z jazzem oraz rytmami Bliskiego Wschodu, Ameryki Łacińskiej i Afryki Północnej. Ma na koncie nagrodę Juno za album „Free Fall”, dziesięć złotych i platynowych płyt oraz ponad dwa miliony sprzedanych egzemplarzy. W 2023 roku wystąpił na festiwalu gitarowym Erica Claptona Crossroads, a jesienią 2026 roku wydał album „Past the Breakwater”." },
      { h: "Koncert we Wrocławiu w dniu urodzin artysty" },
      { p: "Wrocławski koncert ma wyjątkowy charakter: 28 listopada to dzień urodzin Jessego Cooka. Artysta wielokrotnie podkreślał, że lubi grać w Polsce, a podczas wcześniejszych wizyt świętował tu urodziny razem z publicznością." },
      { h: "Najważniejsze informacje" },
      { list: [
        "Wrocław – niedziela, 28 listopada 2027, Narodowe Forum Muzyki, Sala Główna, plac Wolności 1",
        "Warszawa – środa, 1 grudnia 2027, Filharmonia Narodowa, Sala Koncertowa, ul. Jasna 5",
        "Bilety: sprzedaż ruszy wkrótce, ceny wg strefy na sali, wybór miejsca na planie",
        "Sprzedaż: bilety.elfandango.pl; oferty dla grup i firm – kontakt z organizatorem",
      ] },
    ],
  },
  {
    slug: "jesse-cook-urodziny-koncert-nfm-wroclaw",
    title: "Sto lat, Jesse! Jesse Cook zagra we Wrocławiu w swoje 63. urodziny",
    lead: "28 listopada 2027 Jesse Cook skończy 63 lata – i spędzi ten wieczór na scenie Narodowego Forum Muzyki. To kolejny rozdział jego długiej, ciepłej relacji z polską publicznością.",
    published: "2026-12-08T22:25:00+01:00",
    updated: "2026-12-09T09:45:00+01:00",
    city: "Wrocław", event: "jesse-cook-wroclaw-2027",
    section: "Zapowiedzi",
    keywords: ["Jesse Cook", "urodziny", "Wrocław", "NFM", "koncert 28 listopada"],
    body: [
      { p: "Jesse Cook urodził się 28 listopada 1964 roku w Paryżu. Dokładnie 63 lata później wyjdzie na scenę Sali Głównej Narodowego Forum Muzyki we Wrocławiu. Dla fanów to rzadka okazja, by świętować razem z artystą." },
      { p: "Gitarzysta zna Wrocław dobrze. Podczas jednej z wcześniejszych wizyt zainteresowanie jego koncertem było tak duże, że organizatorzy dołożyli drugi występ tego samego dnia. W 2018 roku zagrał w NFM program „Beyond Borders”. W wywiadach opowiadał, że kilka razy obchodził w Polsce urodziny, a publiczność śpiewała mu ze sceny." },
      { h: "Jak będzie wyglądał koncert" },
      { p: "Koncerty Jessego Cooka to muzyka instrumentalna o ogromnej energii: wirtuozerska gitara flamenco, rytmy rumby, często skrzypce i instrumenty perkusyjne, a do tego sporo humoru i kontaktu z widownią. W programie spodziewamy się zarówno utworów z najnowszej płyty „Past the Breakwater”, jak i klasyków z jego trzydziestoletniej kariery." },
      { h: "Bilety" },
      { p: "Sprzedaż biletów na wrocławski koncert ruszy wkrótce na bilety.elfandango.pl – miejsce wybierzesz na planie Sali Głównej: parter, amfiteatr albo jeden z trzech balkonów. Ceny ogłosimy wraz ze startem sprzedaży." },
    ],
  },
  {
    slug: "koncert-nfm-wroclaw-dojazd-parking-wejscie",
    title: "Koncert w NFM we Wrocławiu: dojazd, parking, wejście – praktyczny przewodnik",
    updated: "2026-12-25T01:00:00+01:00",
    seoTitle: "Parking przy NFM Wrocław, dojazd i wejście na koncert",
    lead: "NFM stoi przy placu Wolności 1, a pod budynkiem jest podziemny parking. Z Rynku dojdziesz pieszo w kilka minut. Sprawdź dojazd i o której przyjść.",
    published: "2026-12-08T22:20:00+01:00",
    city: "Wrocław", event: "jesse-cook-wroclaw-2027",
    section: "Poradnik widza",
    keywords: ["NFM", "Narodowe Forum Muzyki", "dojazd", "parking", "Wrocław", "Sala Główna"],
    body: [
      { p: "Narodowe Forum Muzyki im. Witolda Lutosławskiego stoi przy placu Wolności 1, w ścisłym centrum Wrocławia – obok Opery i kilka minut spacerem od Rynku. Budynek otwarto w 2015 roku; jego Sala Główna mieści około 1800 osób na parterze, amfiteatrze, chórze i trzech balkonach." },
      { h: "Dojazd i parking" },
      { list: [
        "Pieszo: z Rynku i okolic Starego Miasta dojdziesz w kilka minut.",
        "Komunikacją miejską: w pobliżu placu Wolności zatrzymują się tramwaje i autobusy jadące przez centrum – sprawdź aktualny rozkład w serwisie przewoźnika.",
        "Samochodem: pod budynkiem NFM jest podziemny parking. W dniu koncertu warto przyjechać wcześniej.",
      ] },
      { h: "O której przyjść" },
      { p: "Koncert zaplanowany jest na godz. 19:00, a wejście na salę rusza godzinę wcześniej. Przyjdź z wyprzedzeniem, by spokojnie zostawić okrycie w szatni i odnaleźć miejsce – sala jest duża, a numerację miejsc znajdziesz na bilecie." },
      { h: "Bilet przy wejściu" },
      { p: "Każdy bilet ma własny kod QR i wpuszcza jedną osobę. Możesz go wydrukować albo pokazać na telefonie. Jeśli kupiłeś kilka biletów, prześlij osobom towarzyszącym ich bilety – każdy kod działa tylko raz." },
    ],
  },
  {
    slug: "koncert-filharmonia-narodowa-warszawa-dojazd-wejscie",
    title: "Jesse Cook w Filharmonii Narodowej: dojazd, wejście i co warto wiedzieć",
    lead: "1 grudnia 2027 Jesse Cook zagra w Sali Koncertowej Filharmonii Narodowej przy ul. Jasnej 5. Podpowiadamy, jak dotrzeć i jak przygotować się do wieczoru.",
    published: "2026-12-08T22:15:00+01:00",
    updated: "2026-12-09T09:45:00+01:00",
    city: "Warszawa", event: "jesse-cook-warszawa-2027",
    section: "Poradnik widza",
    keywords: ["Filharmonia Narodowa", "Warszawa", "dojazd", "ul. Jasna 5", "koncert"],
    body: [
      { p: "Filharmonia Narodowa działa od 1901 roku – jej pierwszy koncert poprowadził Emil Młynarski, a solistą był Ignacy Jan Paderewski. Dziś to jedna z najważniejszych sal koncertowych w Polsce i miejsce Konkursu Chopinowskiego. Kameralna Sala Koncertowa daje wyjątkowo bliski kontakt z artystą." },
      { h: "Dojazd" },
      { list: [
        "Adres: ul. Jasna 5, Warszawa (Śródmieście).",
        "Metro: najbliżej są stacje Świętokrzyska i Centrum – stamtąd kilka minut pieszo.",
        "Samochodem: w centrum miasta miejsca parkingowe są ograniczone; najwygodniej dojechać komunikacją miejską.",
      ] },
      { h: "Wejście i bilety" },
      { p: "Koncert zaplanowany jest na godz. 19:00, wejście od 18:00. Bilety kupisz na bilety.elfandango.pl z wyborem miejsca na planie sali – sprzedaż ruszy wkrótce. Bilet PDF z kodem QR pokażesz przy wejściu na telefonie albo wydrukowany." },
    ],
  },
  {
    slug: "czym-jest-nuevo-flamenco-muzyka-jesse-cooka",
    title: "Czym jest nuevo flamenco? Przewodnik po muzyce Jessego Cooka",
    lead: "Gitara flamenco, rumba, jazz i muzyka świata – wyjaśniamy, co gra Jesse Cook i od których płyt zacząć przed koncertem.",
    published: "2026-12-08T22:10:00+01:00",
    section: "Muzyka",
    keywords: ["nuevo flamenco", "rumba flamenca", "Jesse Cook", "płyty", "gitara"],
    body: [
      { p: "Nuevo flamenco to współczesny nurt, który z tradycyjnego flamenco bierze gitarową technikę, rytm i temperament, a łączy je z harmonią jazzu, popu i muzyki świata. Jesse Cook jest jednym z jego najbardziej rozpoznawalnych twórców." },
      { h: "Rumba flamenca – serce jego stylu" },
      { p: "W dzieciństwie Cook mieszkał we Francji i Hiszpanii. W okolicach Arles i Camargue usłyszał taneczną rumbę gitarzystów romskich – rytm, który stał się fundamentem jego muzyki. Później uczył się gitary klasycznej, flamenco i jazzu, m.in. w Royal Conservatory of Music, na York University i w Berklee College of Music." },
      { h: "Od czego zacząć słuchanie" },
      { list: [
        "„Tempest” (1995) – debiut, od którego wszystko się zaczęło.",
        "„Free Fall” (2000) – album nagrodzony Juno.",
        "„Nomad” (2003) – podróż przez Kair i Bliski Wschód.",
        "„The Blue Guitar Sessions” (2012) – nastrojowa, kameralna płyta.",
        "„Libre” (2021) – gitara hiszpańska spotyka algierskiego multiinstrumentalistę Fethi Nadjema i bity 808.",
        "„Past the Breakwater” (2026) – najnowszy album studyjny.",
      ] },
      { p: "Na żywo te utwory brzmią jeszcze mocniej – koncert to najlepszy sposób, by poczuć, dlaczego jego muzyka porywa publiczność na całym świecie." },
    ],
  },
];

/** Adres kanoniczny artykułu (ten sam tekst jest też na drugiej stronie, z rel=canonical do tego adresu). */
export const articleUrl = (a: Article, biletySite: string) => (a.home === "fandango" ? "https://elfandango.pl" : biletySite) + `/aktualnosci/${a.slug}`;
export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);
export const articleAuthor = (a: Article) => a.author ?? "katarzyna-krzysztyniak";
export const articlesSorted = () => [...ARTICLES].sort((a, b) => b.published.localeCompare(a.published));
