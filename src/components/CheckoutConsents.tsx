/** Zgody i informacje przed zapłatą (regulamin, brak prawa odstąpienia, marketing, RODO) – wspólne dla obu formularzy zakupu. */
export default function CheckoutConsents() {
  return (
    <div className="consents">
      <div className="check"><input id="terms" name="terms" type="checkbox" required /><label htmlFor="terms" style={{ margin: 0 }}>Zapoznałem/am się z <a href="/regulamin" target="_blank">Regulaminem sprzedaży biletów</a> i akceptuję jego postanowienia. <span aria-hidden="true">*</span></label></div>
      <div className="check"><input id="nowithdrawal" name="nowithdrawal" type="checkbox" required /><label htmlFor="nowithdrawal" style={{ margin: 0 }}>Przyjmuję do wiadomości, że w przypadku zakupu biletów na wydarzenie odbywające się w oznaczonym terminie nie przysługuje mi ustawowe prawo odstąpienia od umowy zawartej na odległość. <span aria-hidden="true">*</span></label></div>
      <div className="check"><input id="marketing" name="marketing" type="checkbox" /><label htmlFor="marketing" style={{ margin: 0 }}>Chcę otrzymywać od Stowarzyszenia FANDANGO POLSKA e-mailem informacje o nadchodzących koncertach, festiwalach i przedsprzedażach. Wyrażam zgodę na przetwarzanie mojego adresu e-mail w tym celu. Zgodę mogę wycofać w dowolnym momencie (opcjonalnie).</label></div>
      <p className="note">Administratorem Twoich danych osobowych jest Stowarzyszenie FANDANGO POLSKA, ul. Białoskórnicza 26/27 lok. U1A, 50-134 Wrocław. Dane przetwarzamy, aby zrealizować zamówienie i wykonać obowiązki prawne, a za Twoją zgodą – do wysyłki informacji o koncertach. Szczegóły i Twoje prawa: <a href="/polityka-prywatnosci" target="_blank">Polityka prywatności</a>. <span aria-hidden="true">*</span> pola wymagane.</p>
    </div>
  );
}
