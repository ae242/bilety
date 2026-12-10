export const TZ = "Europe/Warsaw";

export function zl(grosze: number): string {
  return (grosze / 100).toLocaleString("pl-PL", { minimumFractionDigits: grosze % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " zł";
}

export function dateLong(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export function time(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** Sektor biletów nienumerowanych (wejściówek) – zob. migracja general_admission. */
export const GA_SECTION = "Wejściówka";
export const isGa = (section: string | null | undefined) => section === GA_SECTION;

/** Opis miejsca. Bilet nienumerowany: dla klienta bez numeru (to nie numer miejsca), w panelu z numerem sztuki. */
export function seatLabel(s: { section: string; row_label: string; number: number }, opts: { admin?: boolean } = {}): string {
  if (isGa(s.section)) return opts.admin ? `Bilet nienumerowany (nr ${s.number})` : "Bilet nienumerowany – wolny wybór miejsca";
  return `${s.section}, rząd ${s.row_label}, miejsce ${s.number}`;
}

export const ERRORS: Record<string, string> = {
  SEATS_UNAVAILABLE: "Część wybranych miejsc właśnie ktoś zarezerwował. Odświeżyliśmy plan sali, wybierz inne.",
  SALES_CLOSED: "Sprzedaż na ten koncert jest zamknięta.",
  BAD_SEAT_COUNT: "Wybierz od 1 do 10 miejsc.",
  HOLD_EXPIRED: "Czas rezerwacji minął. Wybierz miejsca ponownie.",
  HOLD_LOCKED: "To zamówienie jest już w trakcie płatności.",
  EVENT_NOT_FOUND: "Nie znaleźliśmy tego koncertu.",
  PAYMENT_ERROR: "Nie udało się uruchomić płatności. Spróbuj ponownie za chwilę.",
  INVALID_INPUT: "Sprawdź dane w formularzu.",
  NIP_INVALID: "Ten NIP jest niepoprawny – sprawdź cyfry.",
  INVOICE_DATA_MISSING: "Do faktury podaj nazwę firmy i miejscowość.",
};

/** Domyślny tekst „Przed wejściem” na bilecie PDF (w panelu można go zmienić dla koncertu). */
export const DEFAULT_ENTRY_NOTE = "Drzwi otwieramy 30 minut przed koncertem. Kod QR wpuszcza jedną osobę i działa raz – nie publikuj zdjęcia biletu. Bilet możesz pokazać na telefonie albo wydrukowany.";

/** NIP: 10 cyfr z poprawną cyfrą kontrolną (myślniki i spacje są pomijane). */
export function nipValid(nip: string): boolean {
  const d = nip.replace(/\D/g, "");
  if (d.length !== 10) return false;
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  return w.reduce((t, x, i) => t + x * +d[i], 0) % 11 === +d[9];
}
