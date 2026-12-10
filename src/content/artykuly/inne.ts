import type { Draft } from ".";

const A = "/img/artykuly";

export const PREZENT_KONCERTY: Draft = {
  no: 5,
  slug: "bilet-na-koncert-prezent-swieta-gitara-wroclaw-2027",
  title: "Prezent dla fana gitary, który dojdzie nawet w Wigilię: koncerty Restka i Jessego Cooka w 2027 roku",
  seoTitle: "Bilet na koncert na prezent: Restek i Jesse Cook 2027",
  lead: "Bilet na koncert nie musi zmieścić się pod choinką – wystarczy e-mail z PDF-em. Podpowiadamy, jak podarować wieczór z gitarą: od lutowego recitalu Piotra „Restka” Resteckiego w Mleczarni po listopadowe koncerty Jessego Cooka we Wrocławiu i Warszawie.",
  city: "Wrocław",
  image: { src: `${A}/h-prezent-koncerty-16x9.jpg`, w: 1920, h: 1080, alt: "Kolaż: z lewej uśmiechnięty Piotr Restecki z gitarą akustyczną, z prawej Jesse Cook grający na gitarze flamenco na scenie", caption: "Piotr Restecki (fot. Michał Walczak) i Jesse Cook (fot. Jarek Pępkowski)." },
  section: "Poradnik widza",
  keywords: ["prezent", "święta", "bilet na koncert", "prezent na ostatnią chwilę", "Wrocław", "Warszawa", "Piotr Restecki", "Jesse Cook", "Mleczarnia", "NFM", "Filharmonia Narodowa"],
  ctaLinks: [
    { href: "/piotr-restecki-wroclaw-2027", label: "Bilety – Restecki, 21.02.2027" },
    { href: "/jesse-cook-wroclaw-2027", label: "Jesse Cook – Wrocław 28.11" },
    { href: "/jesse-cook-warszawa-2027", label: "Jesse Cook – Warszawa 1.12" },
  ],
  body: [
    { p: "Kurierzy mają swoje terminy, a półki w sklepach pustoszeją z każdym dniem grudnia. Bilet na koncert ma tę zaletę, że dochodzi od razu. Po opłaceniu zamówienia na bilety.elfandango.pl bilety z kodami QR przychodzą e-mailem jako PDF – także w Wigilię wieczorem. Można je wydrukować i włożyć do kartki albo przesłać obdarowanemu." },
    { p: "Bilety są nieimienne i zgodnie z regulaminem można je bezpłatnie przekazać innej osobie. Przy wejściu wystarczy pokazać kod QR na telefonie albo na wydruku." },
    { h: "Luty: Piotr „Restek” Restecki – „Ritual” w Mleczarni" },
    { p: "Prezent dla kogoś, kto lubi muzykę z bliska. Restek – gitarzysta fingerstyle, finalista pierwszej edycji „Must Be the Music” – gra sam, ale brzmi jak cały zespół: melodia, bas i rytm wychodzą spod palców jednego muzyka. W programie „Ritual” sięgnie też po gitarę harfową, handpan i własny głos." },
    { list: [
      "Niedziela, 21 lutego 2027, godz. 18:00",
      "Klubokawiarnia Mleczarnia, ul. Pawła Włodkowica 5, Wrocław – kameralna sala w Dzielnicy Czterech Świątyń",
      "Bilety nienumerowane: 79 zł online (bez prowizji), 90 zł w dniu koncertu przy wejściu",
      "W jednym zamówieniu do 10 biletów; zamówienia grupowe: bilety@elfandango.pl",
    ] },
    { img: { src: "/img/restecki/art-mleczarnia-scena.jpg", w: 1365, h: 1706, alt: "Piotr Restecki z gitarą na scenie Klubokawiarni Mleczarnia we Wrocławiu, nad sceną szyld Mleczarnia", caption: "Scena Klubokawiarni Mleczarnia przy ul. Włodkowica. Fot. materiały prasowe artysty." } },
    { h: "Listopad i grudzień: Jesse Cook we Wrocławiu i Warszawie" },
    { p: "Kanadyjski gitarzysta, laureat nagrody Juno, łączy rumbę flamenca z jazzem i muzyką świata. Wrocławski koncert w Narodowym Forum Muzyki wypada 28 listopada 2027 r. – w 63. urodziny artysty. Trzy dni później Cook zagra w Filharmonii Narodowej w Warszawie." },
    { p: "Sprzedaż biletów na koncerty Cooka jeszcze nie ruszyła – wystartuje wkrótce, wyłącznie online, z wyborem miejsca na planie sali. Plan sal i strefy można już obejrzeć na stronach koncertów. Jeśli chcesz podarować ten koncert, możesz zrobić to w formie zapowiedzi: wydrukuj plan sali lub zdjęcie artysty, wpisz datę i dopisz, że bilety kupicie razem w dniu startu sprzedaży." },
    { img: { src: `${A}/cook-2009-niebieskie.jpg`, w: 1920, h: 1280, alt: "Jesse Cook gra na gitarze w niebieskim świetle scenicznym", caption: "Jesse Cook na scenie. Fot. M. Mikołajczyk." } },
    { h: "Jak kupić bilet na prezent – krok po kroku" },
    { list: [
      "Wejdź na stronę koncertu i wybierz liczbę biletów (na Jessego Cooka – miejsca na planie sali, gdy ruszy sprzedaż).",
      "Podaj swój e-mail – na niego przyjdą bilety i potwierdzenie płatności.",
      "Zapłać online. Bilety w PDF przyjdą zwykle w ciągu kilku minut.",
      "Wydrukuj bilet i włóż go do kartki albo prześlij PDF obdarowanemu.",
    ] },
    { p: "Pytania o zamówienia grupowe i nietypowe prezenty, np. kilka biletów dla firmy lub rodziny, wysyłaj na bilety@elfandango.pl." },
  ],
};
