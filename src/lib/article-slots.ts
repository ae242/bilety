import { TZ } from "./format";

/** Dzienne okienka publikacji artykułów (czas polski) i losowe przesunięcie w minutach. */
export const SLOTS: [number, number][] = [[8, 37], [13, 56]];
const JITTER_MIN = 6;

/** Przesunięcie strefy Europe/Warsaw (w minutach) w danym momencie. */
function tzOffsetMin(at: Date): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - at.getTime()) / 60000);
}
/** Czas lokalny w Polsce → Date (UTC). */
export function warsaw(y: number, m: number, d: number, h: number, mi: number): Date {
  const guess = new Date(Date.UTC(y, m - 1, d, h, mi));
  return new Date(guess.getTime() - tzOffsetMin(guess) * 60000);
}
function warsawYmd(at: Date): [number, number, number] {
  const s = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
  const [y, m, d] = s.split("-").map(Number);
  return [y, m, d];
}

/** Najbliższe wolne okienko publikacji (dzień × [8:37, 13:56]) z losowym przesunięciem ±6 min. */
export function nextFreeSlot(taken: Date[], now = new Date(), rand = Math.random): Date {
  const [y, m, d] = warsawYmd(now);
  for (let day = 0; day < 400; day++) {
    for (const [h, mi] of SLOTS) {
      const base = warsaw(y, m, d + day, h, mi);
      if (base.getTime() - now.getTime() < 15 * 60000) continue;
      if (taken.some((t) => Math.abs(t.getTime() - base.getTime()) < 120 * 60000)) continue;
      const jitter = Math.round((rand() * 2 - 1) * JITTER_MIN);
      return new Date(base.getTime() + jitter * 60000);
    }
  }
  throw new Error("NO_SLOT");
}
