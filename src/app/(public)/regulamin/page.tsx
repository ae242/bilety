import type { Metadata } from "next";
import { env } from "@/lib/env";
export const metadata: Metadata = { title: { absolute: "Regulamin sprzedaży biletów – Jesse Cook w Polsce 2027" }, description: "Zasady zakupu biletów online na koncerty Jessego Cooka we Wrocławiu (NFM) i w Warszawie (Filharmonia Narodowa) w 2027 roku oraz na inne koncerty organizatora.", alternates: { canonical: "/regulamin" } };

export default function Regulamin() {
  const org = env.organizer();
  return (
    <main className="wrap prose">
      <h1>Regulamin sprzedaży biletów</h1>
      <div className="msg">Szablon do uzupełnienia przez organizatora i zweryfikowania przez prawnika przed uruchomieniem sprzedaży.</div>
      <h2>1. Organizator i sprzedawca</h2>
      <p>{org.name}, {org.details.replace(/\n/g, ", ")}, e-mail <a href={`mailto:${org.supportEmail}`}>{org.supportEmail}</a>.</p>
      <h2>2. Zakup biletu</h2>
      <p>Bilety kupuje się online z wyborem miejsca na planie sali, a na koncerty z biletami nienumerowanymi – przez wybór liczby biletów (miejsca na sali zajmuje się wtedy według kolejności przybycia). Wybrane bilety są rezerwowane na 10 minut na wypełnienie danych, a następnie do 30 minut na płatność. Umowa zostaje zawarta z chwilą potwierdzenia płatności; bilety PDF z kodem QR są wysyłane e-mailem i dostępne do pobrania na stronie zamówienia.</p>
      <h2>3. Płatności</h2>
      <p>Płatności obsługuje [OPERATOR PŁATNOŚCI]. Ceny są cenami brutto i zawierają wszystkie opłaty.</p>
      <h2>4. Zwroty i odwołanie wydarzenia</h2>
      <p>[ZASADY ZWROTÓW]. Prawo odstąpienia od umowy zawartej na odległość nie przysługuje w przypadku usług związanych z wydarzeniami rozrywkowymi, jeżeli w umowie oznaczono dzień lub okres świadczenia usługi (art. 38 pkt 12 ustawy o prawach konsumenta) – do weryfikacji przez prawnika. W razie odwołania koncertu [ZASADY].</p>
      <h2>5. Wejście na koncert</h2>
      <p>Każdy bilet uprawnia jedną osobę do jednorazowego wejścia. Kod QR jest unieważniany przy pierwszym skanie. [ZASADY OBIEKTU].</p>
      <h2>6. Reklamacje</h2>
      <p>[TRYB REKLAMACJI].</p>
    </main>
  );
}
