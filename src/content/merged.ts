/** Regulamin i polityka po połączeniu domen: serwis sprzedaży to elfandango.pl. Adresy e-mail zostają bez zmian. */
export const MERGED_SINCE = "26.12.2026";

export const mergedRegulamin = (html: string) =>
  html
    // w podpisie pod regulaminem www.elfandango.pl już jest – bez powtórki
    .replace(/<br \/>\s*bilety\.elfandango\.pl(?=<br \/>)/, "")
    .replaceAll("bilety.elfandango.pl", "elfandango.pl")
    .replaceAll("10.12.2026", MERGED_SINCE);

export const mergedPolityka = (html: string) =>
  html.replace(
    /Polityka dotyczy serwisu[\s\S]*?<\/p>/,
    "Polityka dotyczy serwisu <strong>elfandango.pl</strong> – strony Fandango Polska, na której sprzedajemy też bilety na organizowane przez nas koncerty.</p>",
  );
