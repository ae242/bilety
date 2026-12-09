/**
 * Treści o artyście i salach – jedno źródło dla strony, schema.org i llms.txt.
 * Fakty sprawdzone w źródłach publicznych (Wikipedia, jessecook.com, prasa muzyczna, NFM, Filharmonia Narodowa) – 12.2026.
 */

export const ARTIST = {
  name: "Jesse Cook",
  fullName: "Jesse Arnaud Cook",
  birthDate: "1964-11-28",
  birthPlace: "Paryż, Francja",
  origin: "Toronto, Kanada",
  genres: ["nuevo flamenco", "rumba flamenca", "world music", "jazz"],
  tagline: "Mistrz nuevo flamenco i gitary świata",
  short:
    "Jesse Cook to kanadyjski gitarzysta, kompozytor i producent, jedna z najważniejszych postaci nuevo flamenco. Łączy hiszpańską gitarę i rumbę flamenca z jazzem, rytmami Bliskiego Wschodu, Ameryki Łacińskiej i Afryki Północnej.",
  official: "https://www.jessecook.com",
  sameAs: [
    "https://www.jessecook.com",
    "https://en.wikipedia.org/wiki/Jesse_Cook",
    "https://open.spotify.com/artist/0fZ2s0I6Gyt60JUJybaEZA",
    "https://music.apple.com/artist/538660",
    "https://www.youtube.com/@jessecookhq",
    "https://www.instagram.com/musicianjessecook/",
    "https://www.facebook.com/JesseCookHQ/",
  ],
  spotify: "https://open.spotify.com/artist/0fZ2s0I6Gyt60JUJybaEZA",
  youtube: "https://www.youtube.com/@jessecookhq",
};

export const BIO: string[] = [
  "Jesse Cook urodził się 28 listopada 1964 roku w Paryżu w kanadyjskiej rodzinie – jego ojciec był fotografem i filmowcem, matka reżyserką i producentką telewizyjną. Dzieciństwo spędził między Paryżem, południem Francji a Barceloną. To tam, w okolicach Arles i Camargue, usłyszał rytmiczną rumbę gitarzystów romskich, która na zawsze ukształtowała jego brzmienie.",
  "Po powrocie do Toronto przez kilkanaście lat uczył się gitary klasycznej, a potem studiował w Royal Conservatory of Music, na York University i w Berklee College of Music. Wracał też do Hiszpanii, by uczyć się flamenco od mistrzów z Andaluzji i Madrytu – stąd w jego grze trzy tradycje: klasyka, flamenco i jazz.",
  "Debiutancki album „Tempest” wydał w 1995 roku i od razu zdobył publiczność w Kanadzie i USA. Od tamtej pory nagrał kilkanaście płyt, z których dziesięć zdobyło status złotej lub platynowej, a łączna sprzedaż przekroczyła dwa miliony egzemplarzy. W 2001 roku otrzymał nagrodę Juno (kanadyjski odpowiednik Grammy) za album „Free Fall” – to jedna z jedenastu nominacji do tej nagrody w jego karierze.",
  "Magazyn „Acoustic Guitar” w plebiscycie Player's Choice 2009 przyznał mu srebro w kategorii flamenco – złoto otrzymał Paco de Lucía. Jest też laureatem nagrody Gemini i trzykrotnie zdobył tytuł Gitarzysty Roku Canadian Smooth Jazz Awards. Nagrał pięć koncertów dla amerykańskiej telewizji PBS, a w 2023 roku wystąpił na festiwalu Erica Claptona Crossroads Guitar Festival.",
  "Na scenie Jesse Cook to energia, humor i wirtuozeria – ze swoim zespołem zamienia każdą salę koncertową w podróż od andaluzyjskiego patio przez Kair po Rio de Janeiro. W 2026 roku wydał najnowszy album „Past the Breakwater”.",
];

export const MUSIC = {
  title: "Jaką muzykę gra Jesse Cook?",
  paragraphs: [
    "Nuevo flamenco (nowe flamenco) to współczesny nurt, który bierze z tradycyjnego flamenco gitarową technikę, rytm i temperament, a łączy je z harmonią jazzu, popu i muzyki świata. Jesse Cook jest jednym z jego najbardziej rozpoznawalnych twórców na świecie.",
    "Podstawą jego stylu jest rumba flamenca – taneczna, porywająca odmiana flamenco grana przez gitarzystów z południa Francji i Hiszpanii. Cook dokłada do niej instrumenty i rytmy z całego świata: egipskie i perskie melodie, afro-kubańską perkusję, brazylijską sambę, a na ostatnich płytach także elektronikę i bity 808.",
    "To muzyka instrumentalna, melodyjna i bardzo energetyczna – trafia zarówno do miłośników gitary i jazzu, jak i do osób, które po prostu lubią piękne, żywe brzmienie na koncercie.",
  ],
  keywords: ["gitara hiszpańska", "nuevo flamenco", "rumba flamenca", "world music", "jazz", "muzyka instrumentalna"],
};

export const ALBUMS: { year: number; title: string; note: string }[] = [
  { year: 1995, title: "Tempest", note: "debiut, który otworzył mu drogę do światowej kariery" },
  { year: 1996, title: "Gravity", note: "drugi album, umocnienie stylu rumba flamenca" },
  { year: 1998, title: "Vertigo", note: "z gościnnym udziałem m.in. Buckwheat Zydeco, cover „Fragile” Stinga" },
  { year: 2000, title: "Free Fall", note: "nagroda Juno 2001 – Najlepszy Album Instrumentalny" },
  { year: 2003, title: "Nomad", note: "nagrania m.in. w Kairze, gościnnie Flora Purim" },
  { year: 2007, title: "Frontiers", note: "nominacja do Juno w kategorii World Music" },
  { year: 2009, title: "The Rumba Foundation", note: "hołd dla rumby – korzeni jego stylu" },
  { year: 2012, title: "The Blue Guitar Sessions", note: "intymna, nastrojowa płyta – nr 1 na liście albumów new age" },
  { year: 2015, title: "One World", note: "muzyczna podróż bez granic gatunków" },
  { year: 2017, title: "Beyond Borders", note: "program, z którym zagrał w NFM w 2018 roku" },
  { year: 2021, title: "Libre", note: "gitara hiszpańska spotyka algierskiego multiinstrumentalistę Fethi Nadjema i bity 808" },
  { year: 2026, title: "Past the Breakwater", note: "najnowszy album studyjny" },
];

export const FACTS: { value: string; label: string }[] = [
  { value: "Juno", label: "nagroda za album „Free Fall” i 11 nominacji" },
  { value: "2 mln+", label: "sprzedanych płyt, 10 złotych i platynowych albumów" },
  { value: "30 lat", label: "na scenach całego świata, tysiące koncertów" },
  { value: "Crossroads", label: "występ na festiwalu Erica Claptona (2023)" },
];

export const POLAND = {
  title: "Jesse Cook i Polska",
  paragraphs: [
    "Polska publiczność zna Jessego Cooka od lat i zawsze przyjmuje go entuzjastycznie. Podczas festiwalu gitarowego we Wrocławiu zainteresowanie było tak duże, że organizatorzy dołożyli drugi koncert tego samego dnia. W 2018 roku wystąpił w Narodowym Forum Muzyki z programem „Beyond Borders”, a w 2024 roku wrócił z trasą koncertową po Polsce, grając m.in. w Warszawie.",
    "Artysta sam podkreśla, że kocha Polskę – kilka razy świętował tu swoje urodziny, a publiczność śpiewała mu ze sceny urodzinowe „Happy Birthday”. W 2027 roku historia zatoczy koło: koncert we Wrocławiu 28 listopada odbędzie się dokładnie w dniu urodzin artysty. Tym razem zaśpiewajmy mu polskie „Sto lat”!",
  ],
};

export type VenueInfo = { about: string; access: string; mapsQuery: string; url: string };
export const VENUES: Record<string, VenueInfo> = {
  "nfm-wroclaw": {
    about:
      "Narodowe Forum Muzyki im. Witolda Lutosławskiego, otwarte w 2015 roku przy placu Wolności, to jeden z największych i najnowocześniejszych obiektów koncertowych w Europie Środkowej. Sala Główna ma około 1800 miejsc na parterze, amfiteatrze, chórze i trzech balkonach, a jej akustyka zachwyca zarówno orkiestry symfoniczne, jak i gwiazdy muzyki świata.",
    access: "Centrum Wrocławia, obok Starego Miasta i Opery. Pod budynkiem znajduje się podziemny parking.",
    mapsQuery: "Narodowe Forum Muzyki, plac Wolności 1, Wrocław",
    url: "https://www.nfm.wroclaw.pl",
  },
  "filharmonia-narodowa": {
    about:
      "Filharmonia Narodowa w Warszawie działa od 1901 roku – jej pierwszy koncert poprowadził Emil Młynarski, a solistą był Ignacy Jan Paderewski. To najważniejsza estrada muzyczna w Polsce i siedziba Międzynarodowego Konkursu Pianistycznego im. Fryderyka Chopina. Kameralna, elegancka Sala Koncertowa daje wyjątkowo bliski kontakt z artystą.",
    access: "Ścisłe centrum Warszawy, ul. Jasna 5 – kilka minut pieszo od stacji metra Świętokrzyska i Centrum.",
    mapsQuery: "Filharmonia Narodowa, ul. Jasna 5, Warszawa",
    url: "https://filharmonia.pl",
  },
};

export const EN_SUMMARY =
  "Jesse Cook, the Juno Award–winning Canadian nuevo flamenco guitarist, plays two concerts in Poland in 2027: Wrocław, National Forum of Music (NFM), Main Hall – Sunday 28 November 2027 (the artist's birthday), and Warsaw, National Philharmonic, Concert Hall – Wednesday 1 December 2027. Official tickets with seat selection are sold only online at bilety.elfandango.pl (ticket sales open soon; prices will be announced at launch); e-tickets (PDF with QR code) are delivered by e-mail.";
