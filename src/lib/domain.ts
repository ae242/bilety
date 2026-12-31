/**
 * Połączenie bilety.elfandango.pl z elfandango.pl. Przełącznik ustawia next.config.ts (SINGLE_DOMAIN):
 * produkcja ma „0” (dwie domeny, jak dotąd), podgląd Vercela „1” (jedna domena).
 */
export const MERGED = process.env.NEXT_PUBLIC_SINGLE_DOMAIN === "1";

/** Strona główna sprzedaży biletów. */
export const TICKETS_HOME = MERGED ? "/bilety" : "/";
/** Kotwica na stronie sprzedaży, np. ticketsAnchor("koncerty"). */
export const ticketsAnchor = (id: string) => `${TICKETS_HOME}#${id}`;
/** Nazwa adresu sprzedaży w tekstach. */
export const SHOP_DOMAIN = MERGED ? "elfandango.pl" : "bilety.elfandango.pl";

/** Które artykuły pokazują strony bileterii i wizytówki: po połączeniu jedna wspólna lista. */
export const SHOP_ARTICLES = MERGED ? undefined : ("bilety" as const);
export const FD_ARTICLES = MERGED ? undefined : ("fandango" as const);

/** Wspólne menu po połączeniu domen. */
export const NAV: [href: string, label: string][] = [
  ["/bilety", "Bilety"], ["/#kalendarz", "Kalendarz"], ["/festiwal", "Festiwal"], ["/plyty", "Płyty"], ["/aktualnosci", "Aktualności"], ["/wesprzyj", "Wesprzyj nas"], ["/kontakt", "Kontakt"],
];
