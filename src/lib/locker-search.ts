/** Wyszukiwanie Paczkomatu po ulicy, miejscowości, kodzie pocztowym albo kodzie punktu. */
export type Locker = { code: string; street: string; city: string; postcode: string; hint: string };

export const fold = (s: string) => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const words = (s: string) => fold(s).split(/[^a-z0-9-]+/).filter(Boolean);
const SKIP = new Set(["ul", "ulica", "al", "aleja", "pl", "plac", "os", "osiedle"]);

export type Indexed = Locker & { w: string[]; sw: string[] };
export const indexLockers = (list: Locker[]): Indexed[] => list.map((l) => ({ ...l, sw: words(l.street), w: words(`${l.street} ${l.city} ${l.postcode} ${l.code}`) }));

/** Każde wpisane słowo musi być początkiem słowa w adresie; trafienia w nazwie ulicy idą wyżej. */
export function searchLockers(index: Indexed[], q: string, limit = 30): { total: number; items: Locker[] } {
  const all = words(q);
  const tokens = all.filter((t) => !SKIP.has(t));
  if (!tokens.join("").length || tokens.join("").length < 3) return { total: 0, items: [] };
  const hits: { l: Indexed; score: number }[] = [];
  for (const l of index) {
    let score = 0, ok = true;
    for (const t of tokens) {
      if (!l.w.some((w) => w.startsWith(t))) { ok = false; break; }
      if (l.sw.includes(t)) score += 3;
      else if (l.sw.some((w) => w.startsWith(t))) score += 2;
      else if (l.w.includes(t)) score += 1;
    }
    if (ok) hits.push({ l, score });
  }
  hits.sort((a, b) => b.score - a.score || a.l.city.localeCompare(b.l.city, "pl") || a.l.street.localeCompare(b.l.street, "pl", { numeric: true }));
  return { total: hits.length, items: hits.slice(0, limit).map(({ l }) => ({ code: l.code, street: l.street, city: l.city, postcode: l.postcode, hint: l.hint })) };
}
