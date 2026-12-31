/** Regulamin i polityka po połączeniu domen: serwis sprzedaży to elfandango.pl. Adresy e-mail zostają bez zmian. */
export const MERGED_SINCE = "31.12.2026";
/** Data ostatniej zmiany regulaminu sprzedaży (nowe adresy organizatora). */
export const REGULAMIN_MERGED_SINCE = "31.12.2026";

const DELIVERY = `<h3 id="dostawa">Dostawa płyt i biletów kolekcjonerskich</h3>
<p>Przy zamówieniu z wysyłką podajesz imię i nazwisko, numer telefonu, adres e-mail oraz numer wybranego Paczkomatu albo adres dostawy. Dane w zakresie potrzebnym do doręczenia przekazujemy firmie InPost (Paczkomat®) albo firmie kurierskiej. Podstawą jest wykonanie umowy (art. 6 ust. 1 lit. b RODO).</p>
`;

const DONATIONS = `<h3 id="darowizny">Darowizny</h3>
<p>Gdy wpłacasz darowiznę przez stronę, płatność obsługuje Mollie B.V. – to tam podajesz dane potrzebne do płatności. Otrzymujemy informację o wpłacie (kwota, data, sposób płatności i dane przekazane przez operatora, np. imię i nazwisko płacącego) i przetwarzamy ją, aby przyjąć darowiznę i rozliczyć ją w księgach (art. 6 ust. 1 lit. b i c RODO).</p>
`;

export const mergedRegulamin = (html: string) =>
  html
    // w podpisie pod regulaminem www.elfandango.pl już jest – bez powtórki
    .replace(/<br \/>\s*bilety\.elfandango\.pl(?=<br \/>)/, "")
    .replaceAll("bilety.elfandango.pl", "elfandango.pl")
    .replaceAll("10.12.2026", REGULAMIN_MERGED_SINCE);

export const mergedPolityka = (html: string) =>
  html
    .replace(
      /Polityka dotyczy serwisu[\s\S]*?<\/p>/,
      "Polityka dotyczy serwisu <strong>elfandango.pl</strong> – strony Fandango Polska, na której sprzedajemy też bilety na organizowane przez nas koncerty.</p>",
    )
    .replace('<h3 id="paragon-i-faktura">', DELIVERY + DONATIONS + '<h3 id="paragon-i-faktura">')
    .replace(
      /Odrębnymi administratorami są: /,
      "Odrębnymi administratorami są: <strong>InPost sp. z o.o.</strong> (dostawa do Paczkomatu) i <strong>firma kurierska</strong> realizująca przesyłkę (dostawa kurierska), ",
    );
