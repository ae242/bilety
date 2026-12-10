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
};

export const PEOPLE: Record<string, Person> = {
  "katarzyna-krzysztyniak": {
    slug: "katarzyna-krzysztyniak",
    name: "Katarzyna Krzysztyniak",
    role: "Prezeska Stowarzyszenia FANDANGO POLSKA",
    jobTitle: "Prezeska stowarzyszenia, dyrektorka zarządzająca Festiwalu Flamenco Miasto Krasnali",
    short: "Prezeska Stowarzyszenia FANDANGO POLSKA i dyrektorka zarządzająca Festiwalu Flamenco Miasto Krasnali we Wrocławiu. Promotorka i organizatorka koncertów.",
    bio: [
      "Katarzyna Krzysztyniak jest prezeską Stowarzyszenia FANDANGO POLSKA i dyrektorką zarządzającą Festiwalu Flamenco Miasto Krasnali (Ciudad de Duendes), który razem z Borją Soto stworzyła we Wrocławiu w 2023 roku.",
      "Jest promotorką i organizatorką wielu wydarzeń muzycznych: od comiesięcznego cyklu Wieczory Flamenco, przez koncerty festiwalowe w Narodowym Forum Muzyki, po koncerty Jessego Cooka w Polsce w 2027 roku. To ona zainspirowała Borję Soto do założenia zespołu Los Duendes.",
      "Na tej stronie pisze o koncertach, które organizuje stowarzyszenie, i odpowiada za kontakt z mediami.",
    ],
    email: "kasia@elfandango.pl",
    phone: "+48 793 355 877",
    knowsAbout: ["flamenco", "organizacja koncertów", "muzyka gitarowa", "kultura hiszpańska"],
  },
  "borja-soto": {
    slug: "borja-soto",
    name: "Borja Soto",
    role: "Dyrektor artystyczny",
    jobTitle: "Dyrektor artystyczny Festiwalu Flamenco Miasto Krasnali i cyklu Wieczory Flamenco",
    short: "Śpiewak flamenco (cantaor) z Sewilli, w Polsce od 2013 roku. Założyciel zespołu Los Duendes, dyrektor artystyczny Festiwalu Flamenco Miasto Krasnali i cyklu Wieczory Flamenco, stypendysta Ministra Kultury i Dziedzictwa Narodowego.",
    bio: [],
    knowsAbout: ["flamenco", "cante flamenco"],
  },
};

export const DEFAULT_AUTHOR = "katarzyna-krzysztyniak";

/** Najważniejsze wydarzenia stowarzyszenia (od najnowszych). */
export const HISTORY: { year: string; title: string; text: string }[] = [
  { year: "2027", title: "Jesse Cook w Polsce i koncert Piotra Resteckiego", text: "Koncerty Jessego Cooka w Narodowym Forum Muzyki we Wrocławiu (28 listopada) i w Filharmonii Narodowej w Warszawie (1 grudnia) oraz solowy koncert Piotra „Restka” Resteckiego „Ritual” w Klubokawiarni Mleczarnia (21 lutego). Bilety sprzedajemy sami, na tej stronie." },
  { year: "2026", title: "IV Festiwal Flamenco Miasto Krasnali", text: "15–22 listopada pod hasłem „Flamenco to nie tylko taniec!”: Que Passa (flamenco fusion), Laura de los Ángeles (flamenco na fortepianie) i finał flamenco puro z Lucíą Mantovani, Borją Soto i José Ismaelem Sierrą, a do tego warsztaty i mini targi flamenco." },
  { year: "2025", title: "III edycja festiwalu, Feria de Abril i „Hiszpańska Przygoda”", text: "Andaluzyjska Feria de Abril w Sali Witrażowej Starego Klasztoru (27 kwietnia), cykl kulturalno-edukacyjny „Hiszpańska Przygoda” dla dzieci i młodzieży (rytm, taniec, klub filmowy po hiszpańsku) oraz III Festiwal Flamenco Miasto Krasnali, otwarty koncertem „Mi primer paso”." },
  { year: "2024", title: "II Festiwal Flamenco Miasto Krasnali w NFM", text: "Inauguracja w Sali Głównej Narodowego Forum Muzyki: Dorantes i Pastora Galván (12 października). Dalej m.in. „Flamenco Internacional” z Clarisą Di Salvo, Borją Soto i Vahanem Davtyanem, „Flassico y Cante” w Firleju oraz finał – Barcelona Flamenco Ballet ze spektaklem „Carmen” w NFM (20 października)." },
  { year: "2023", title: "I Międzynarodowy Festiwal Flamenco Miasto Krasnali", text: "4–8 października w Starym Klasztorze: Los Duendes, Fuego, Flamenco Polaco i Manuel Montero Trio oraz warsztaty muzyczne. Festiwal tworzą Katarzyna Krzysztyniak i Borja Soto, we współpracy z agencją KA – International Art Management." },
  { year: "2022", title: "Scena flamenco na Gitarowym Rekordzie Świata", text: "Stowarzyszenie współorganizowało scenę flamenco podczas Gitarowego Rekordu Świata we Wrocławiu." },
  { year: "od 2021", title: "Wieczory Flamenco", text: "Comiesięczny cykl koncertów flamenco we Wrocławiu, na który przychodzi około stu osób. Stowarzyszenie zostało wpisane do KRS w maju 2021 roku, a jego członkowie działali razem już wcześniej." },
];

export const PARTNERS = ["Gmina Wrocław", "Urząd Marszałkowski Województwa Dolnośląskiego", "Ambasada Królestwa Hiszpanii w Polsce", "KA – International Art Management"];
