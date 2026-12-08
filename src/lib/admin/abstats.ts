/** Statystyka testu A/B: test różnicy dwóch proporcji (konwersja) – czyste funkcje. */

function erf(x: number): number {
  // Abramowitz–Stegun 7.1.26
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
const phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

/** Dwustronne p dla różnicy konwersji a1/n1 vs a2/n2. null, gdy brak danych. */
export function twoProportionP(a1: number, n1: number, a2: number, n2: number): number | null {
  if (n1 < 1 || n2 < 1) return null;
  const p = (a1 + a2) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  if (se === 0) return null;
  const z = (a1 / n1 - a2 / n2) / se;
  return 2 * (1 - phi(Math.abs(z)));
}

export type Verdict = "too_little" | "no_difference" | "better" | "worse";
/** Werdykt względem wariantu kontrolnego. Wymaga min. 100 odwiedzających w każdym wariancie i 10 zamówień łącznie. */
export function verdict(a1: number, n1: number, a2: number, n2: number): { v: Verdict; p: number | null } {
  if (n1 < 100 || n2 < 100 || a1 + a2 < 10) return { v: "too_little", p: null };
  const p = twoProportionP(a1, n1, a2, n2);
  if (p == null || p >= 0.05) return { v: "no_difference", p };
  return { v: a1 / n1 > a2 / n2 ? "better" : "worse", p };
}
