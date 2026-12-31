/** Darowizna przez bramkę płatności: kwoty do wyboru i granice dowolnej kwoty (w złotych). */
export const DONATION_PRESETS = [10, 20, 30, 40, 50, 100] as const;
export const DONATION_MIN = 5;
export const DONATION_MAX = 20_000;

/** „25”, „25,50” → grosze; null, gdy to nie kwota albo jest poza zakresem. */
export function donationGrosze(input: string): number | null {
  const s = input.trim().replace(/\s*zł$/i, "").replace(",", ".");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  const g = Math.round(Number(s) * 100);
  return g >= DONATION_MIN * 100 && g <= DONATION_MAX * 100 ? g : null;
}
