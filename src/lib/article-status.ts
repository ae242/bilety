import "server-only";
import type { Article } from "./news";
import { getEvent, getEvents, infoChangedAt, type EventFull } from "./data";

/** Wydarzenia, których dotyczy artykuł, i data ostatniej zmiany ważnej dla czytelnika (artykuł albo sprzedaż/ceny). */
export async function articleStatus(a: Article): Promise<{ events: EventFull[]; modified?: string }> {
  let events: EventFull[] = [];
  if (a.noTickets) return { events, modified: a.updated };
  try { events = a.event ? [await getEvent(a.event)].filter((e): e is EventFull => !!e) : await getEvents(); } catch { events = []; }
  const times = [a.updated, ...events.map(infoChangedAt)].filter((x): x is string => !!x).map((x) => new Date(x).getTime());
  const max = times.length ? Math.max(...times) : 0;
  return { events, modified: max > new Date(a.published).getTime() ? new Date(max).toISOString() : undefined };
}
