/** Numer konta do przelewów: polski NRB (26 cyfr, opcjonalnie z „PL”). Sprawdzana jest suma kontrolna IBAN. */
export function parseAccount(input: string): string | null {
  const d = input.replace(/[\s-]/g, "").replace(/^PL/i, "");
  if (!/^\d{26}$/.test(d)) return null;
  // IBAN mod 97: numer bez cyfr kontrolnych + "PL" (2521) + cyfry kontrolne
  const n = d.slice(2) + "2521" + d.slice(0, 2);
  let r = 0;
  for (const c of n) r = (r * 10 + Number(c)) % 97;
  return r === 1 ? d : null;
}

export const formatAccount = (d: string) => d.replace(/^(\d{2})/, "$1 ").replace(/(\d{4})(?=\d)/g, "$1 ");
