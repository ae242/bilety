import type { Metadata } from "next";
export const metadata: Metadata = { title: { absolute: "Polityka prywatności – Jesse Cook w Polsce 2027" }, description: "Jak przetwarzamy dane osobowe przy sprzedaży biletów na koncerty Jessego Cooka w 2027 roku, w tym pliki cookie i statystyki.", alternates: { canonical: "/polityka-prywatnosci" } };

export default function Privacy() {
  return (
    <main className="wrap prose">
      <h1>Polityka prywatności</h1>
      <div className="msg">Szablon do uzupełnienia przez organizatora i zweryfikowania przed uruchomieniem sprzedaży.</div>
      <h2>Administrator danych</h2>
      <p>[NAZWA ORGANIZATORA], [ADRES], NIP [NIP], [E-MAIL].</p>
      <h2>Jakie dane i po co</h2>
      <p>Imię i nazwisko, e-mail i opcjonalnie telefon – do realizacji zamówienia i wysłania biletów (art. 6 ust. 1 lit. b RODO). Zgoda marketingowa – tylko jeśli ją zaznaczysz (art. 6 ust. 1 lit. a RODO).</p>
      <h2>Odbiorcy</h2>
      <p>Operator płatności [NAZWA], dostawca hostingu i bazy danych (Vercel, Supabase), dostawca wysyłki e-maili (Resend).</p>
      <h2>Okres przechowywania i prawa</h2>
      <p>[OKRES]. Masz prawo dostępu, sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia danych i skargi do Prezesa UODO.</p>
    </main>
  );
}
