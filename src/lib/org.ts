/** O organizatorze: fakty o Stowarzyszeniu FANDANGO POLSKA i autorach treści (strona /o-nas, /autor/*, schema.org, llms.txt). */

export const ORG_SAME_AS = [
  "https://www.facebook.com/FandangoPolska",
  "https://www.instagram.com/fandango_polska",
  "https://elfandango.pl/",
];

export const ORG_FACTS = {
  krs: "0000901393",
  /** Rejestracja w KRS (maj 2021). */
  foundingDate: "2021-05",
  mission:
    "Celem stowarzyszenia jest propagowanie kultury oraz edukacji kulturalnej i artystycznej – zwłaszcza związanej z krajami hiszpańskojęzycznymi – i współpraca artystów z tych krajów z artystami z Polski.",
};

export type Person = {
  slug: string; name: string; role: string; jobTitle: string; short: string; bio: string[];
  email?: string; phone?: string; knowsAbout: string[];
  image?: { src: string; w: number; h: number; alt: string; credit: string };
  roles?: { title: string; org: string; since: string }[];
  experience?: { title: string; years?: string; text: string }[];
  education?: string[];
  alumniOf?: string[];
};

export const PEOPLE: Record<string, Person> = {
  "katarzyna-krzysztyniak": {
    slug: "katarzyna-krzysztyniak",
    name: "Katarzyna Krzysztyniak",
    role: "Prezeska Stowarzyszenia FANDANGO POLSKA",
    jobTitle: "Prezeska Stowarzyszenia FANDANGO POLSKA, producentka i dyrektorka wydarzeń muzycznych",
    short: "Producentka i dyrektorka wydarzeń muzycznych z ponad 20-letnim doświadczeniem: Guitar Masters, Gitarowy Rekord Świata, Festiwal Flamenco Miasto Krasnali. Prezeska Stowarzyszenia FANDANGO POLSKA.",
    bio: [
      "Katarzyna Krzysztyniak od ponad 20 lat organizuje międzynarodowe festiwale, koncerty i produkcje kulturalne. Jest prezeską Stowarzyszenia FANDANGO POLSKA (od 2021 roku), dyrektorką zarządzającą Festiwalu Flamenco Miasto Krasnali (Ciudad de Duendes) we Wrocławiu oraz założycielką agencji KA – International Art Management (od 2009 roku).",
      "Przez ponad dekadę (2005–2016) kierowała jako dyrektorka zarządzająca i wykonawcza Guitar Masters – międzynarodowym konkursem i festiwalem gitarowym we Wrocławiu z koncertami, kursami mistrzowskimi, programem edukacyjnym i międzynarodowym jury. Współtworzyła też Gitarowy Rekord Świata – wielkie wydarzenie plenerowe z tysiącami uczestników.",
      "Współpracowała z artystami z Hiszpanii, Austrii, Kanady i innych krajów – m.in. z Jessem Cookiem, Steve’em Vaiem i zespołem Giulia y los Tellarini. Odpowiada za cały cykl wydarzenia: od koncepcji i budżetu, przez umowy z artystami, logistykę tras i współpracę z instytucjami, po konferencje prasowe i kontakt z mediami.",
      "Jest absolwentką Akademii Muzycznej we Wrocławiu (magisterium z teorii muzyki). Na tej stronie pisze o koncertach, które organizuje stowarzyszenie.",
    ],
    email: "kasia@elfandango.pl",
    phone: "+48 793 355 877",
    knowsAbout: ["flamenco", "muzyka gitarowa", "organizacja koncertów i festiwali", "produkcja wydarzeń międzynarodowych", "teoria muzyki", "kultura hiszpańska"],
    image: { src: "/img/katarzyna-krzysztyniak.jpg", w: 600, h: 750, alt: "Katarzyna Krzysztyniak na scenie, przy mikrofonie, w świetle reflektora", credit: "fot. Wolna Twórczość" },
    roles: [
      { title: "Prezeska", org: "Stowarzyszenie FANDANGO POLSKA", since: "2021" },
      { title: "Założycielka i szefowa", org: "KA – International Art Management", since: "2009" },
    ],
    experience: [
      { title: "Guitar Masters – międzynarodowy konkurs i festiwal gitarowy", years: "2005–2016", text: "Dyrektorka zarządzająca i wykonawcza: wielodniowy festiwal w wielu salach – konkurs, koncerty, kursy mistrzowskie, program edukacyjny, międzynarodowe jury i artyści, tysiące widzów." },
      { title: "Gitarowy Rekord Świata", text: "Koordynacja scen i artystów, zespołów produkcyjnych, bezpieczeństwa, współpracy z władzami i mediami przy wielkim wydarzeniu plenerowym z tysiącami uczestników." },
      { title: "Festiwal Flamenco Miasto Krasnali", years: "od 2023", text: "Dyrektorka zarządzająca kolejnych edycji: współpraca z artystami z Hiszpanii i innych krajów, budżet, partnerzy i sponsorzy, komunikacja z mediami." },
      { title: "Jesse Cook w Polsce", years: "2027", text: "Organizacja koncertów Jessego Cooka w Narodowym Forum Muzyki we Wrocławiu i w Filharmonii Narodowej w Warszawie." },
    ],
    education: [
      "Akademia Muzyczna we Wrocławiu – studia magisterskie, teoria muzyki",
      "Uniwersytet Ekonomiczny we Wrocławiu / IBM GSDC – studia podyplomowe Team Leader",
    ],
    alumniOf: ["Akademia Muzyczna im. Karola Lipińskiego we Wrocławiu", "Uniwersytet Ekonomiczny we Wrocławiu"],
  },

};

export const DEFAULT_AUTHOR = "katarzyna-krzysztyniak";

/** Najważniejsze wydarzenia stowarzyszenia (od najnowszych). */
export const HISTORY: { year: string; title: string; text: string }[] = [
  { year: "2027", title: "Jesse Cook w Polsce i koncert Piotra Resteckiego", text: "Koncerty Jessego Cooka w Narodowym Forum Muzyki we Wrocławiu (28 listopada) i w Filharmonii Narodowej w Warszawie (1 grudnia) oraz solowy koncert Piotra „Restka” Resteckiego „Ritual” w Klubokawiarni Mleczarnia (21 lutego). Bilety sprzedajemy sami, na tej stronie." },
  { year: "2026", title: "IV Festiwal Flamenco Miasto Krasnali", text: "15–22 listopada pod hasłem „Flamenco to nie tylko taniec!”: Que Passa (flamenco fusion), Laura de los Ángeles (flamenco na fortepianie) i finał flamenco puro z Lucíą Mantovani, Borją Soto i José Ismaelem Sierrą, a do tego warsztaty i mini targi flamenco." },
  { year: "2025", title: "III edycja festiwalu, Feria de Abril i „Hiszpańska Przygoda”", text: "Andaluzyjska Feria de Abril w Sali Witrażowej Starego Klasztoru (27 kwietnia), cykl kulturalno-edukacyjny „Hiszpańska Przygoda” dla dzieci i młodzieży (rytm, taniec, klub filmowy po hiszpańsku) oraz III Festiwal Flamenco Miasto Krasnali, otwarty koncertem „Mi primer paso”." },
  { year: "2024", title: "II Festiwal Flamenco Miasto Krasnali w NFM", text: "Inauguracja w Sali Głównej Narodowego Forum Muzyki: Dorantes i Pastora Galván (12 października). Dalej m.in. „Flamenco Internacional” z Clarisą Di Salvo, Borją Soto i Vahanem Davtyanem, „Flassico y Cante” w Firleju oraz finał – Barcelona Flamenco Ballet ze spektaklem „Carmen” w NFM (20 października)." },
  { year: "2023", title: "I Międzynarodowy Festiwal Flamenco Miasto Krasnali", text: "4–8 października w Starym Klasztorze: Los Duendes, Fuego, Flamenco Polaco i Manuel Montero Trio oraz warsztaty muzyczne. Festiwal organizujemy we współpracy z agencją KA – International Art Management." },
  { year: "2022", title: "Scena flamenco na Gitarowym Rekordzie Świata", text: "Stowarzyszenie współorganizowało scenę flamenco podczas Gitarowego Rekordu Świata we Wrocławiu." },
  { year: "od 2021", title: "Wieczory Flamenco", text: "Comiesięczny cykl koncertów flamenco we Wrocławiu, na który przychodzi około stu osób. Stowarzyszenie zostało wpisane do KRS w maju 2021 roku, a jego członkowie działali razem już wcześniej." },
];

export const PARTNERS = ["Gmina Wrocław", "Urząd Marszałkowski Województwa Dolnośląskiego", "Ambasada Królestwa Hiszpanii w Polsce", "KA – International Art Management"];
