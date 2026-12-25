import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Zwroty i reklamacje płyt CD – Fandango Polska" },
  description: "Zwrot płyty w ciągu 14 dni, koszt odesłania, zwrot pieniędzy i reklamacje w sklepie z płytami Fandango Polska.",
  alternates: { canonical: "/zwroty-plyt" },
};

export default function ZwrotyPlyt() {
  return (
    <main className="wrap prose regulamin">
      <h1>Zwroty i reklamacje płyt CD</h1>
      <p>Sprzedawcą jest <strong>Fandango Polska</strong>, ul. Białoskórnicza 26/27 lok. U1A, 50-134 Wrocław, KRS 0000901393, NIP 8992899337, e-mail <a href="mailto:bilety@elfandango.pl">bilety@elfandango.pl</a>. Zasady dotyczą płyt kupionych w sklepie elfandango.pl/plyty przez konsumentów oraz przedsiębiorców na prawach konsumenta.</p>

      <h2>Odstąpienie od umowy w ciągu 14 dni</h2>
      <p>Możesz odstąpić od umowy bez podawania przyczyny w ciągu 14 dni od dnia otrzymania paczki. Wystarczy przed upływem tego terminu wysłać oświadczenie na <a href="mailto:bilety@elfandango.pl">bilety@elfandango.pl</a> lub listownie na adres sprzedawcy. Potwierdzimy jego otrzymanie e-mailem.</p>
      <p><strong>Wyjątek:</strong> nie można odstąpić od umowy co do płyty dostarczonej w zapieczętowanym opakowaniu, jeżeli opakowanie zostało po dostarczeniu otwarte.</p>

      <h2>Odesłanie płyty – na koszt kupującego</h2>
      <p>Odeślij płytę w ciągu 14 dni od odstąpienia na adres: Fandango Polska, ul. Białoskórnicza 26/27 lok. U1A, 50-134 Wrocław. <strong>Bezpośredni koszt odesłania ponosi kupujący.</strong> Nie przyjmujemy przesyłek za pobraniem. Zapakuj płytę tak, aby nie uległa uszkodzeniu, i podaj numer zamówienia.</p>

      <h2>Zwrot pieniędzy</h2>
      <p>Zwrócimy płatność w ciągu 14 dni od otrzymania oświadczenia, wraz z kosztem najtańszej oferowanej przez nas dostawy (jeśli wybrałeś droższą, różnicy nie zwracamy). Możemy wstrzymać się ze zwrotem do otrzymania płyty lub dowodu jej odesłania. Pieniądze wrócą tym samym sposobem płatności, chyba że wyraźnie uzgodnimy inny, bez dodatkowych kosztów dla Ciebie. Odpowiadasz za zmniejszenie wartości płyty wynikające z korzystania z niej w sposób wykraczający poza sprawdzenie jej cech.</p>

      <h2>Reklamacje</h2>
      <p>Jeżeli płyta jest wadliwa, uszkodzona lub niezgodna z zamówieniem, napisz na <a href="mailto:bilety@elfandango.pl">bilety@elfandango.pl</a>: podaj numer zamówienia, opisz problem i dołącz zdjęcie, jeśli możesz. Otwarcie opakowania nie odbiera prawa do reklamacji. Odpowiemy w ciągu 14 dni. Koszt odesłania reklamowanej płyty i jej wymiany ponosimy my.</p>

      <h2>Wzór oświadczenia o odstąpieniu od umowy</h2>
      <p>Nie musisz z niego korzystać.</p>
      <blockquote>
        <p>Adresat: Fandango Polska, ul. Białoskórnicza 26/27 lok. U1A, 50-134 Wrocław, bilety@elfandango.pl<br />
        Informuję o odstąpieniu od umowy sprzedaży następujących towarów: …<br />
        Numer zamówienia: …<br />
        Data otrzymania paczki: …<br />
        Imię i nazwisko: …<br />
        Adres: …<br />
        Data i podpis (podpis tylko w wersji papierowej): …</p>
      </blockquote>
    </main>
  );
}
