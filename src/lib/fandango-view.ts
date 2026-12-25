import "server-only";
import { getEvents, getOtherEvents, salesEnded, soonLabel, JESSE, type EventFull } from "./data";
import { CONCERTS } from "./concerts";
import { ARTIST } from "./content";
import { TZ, zl } from "./format";
import { ADVENTURE, LINK, FESTIVAL, PLACES } from "./fandango";

/** Koncert z biletami, gotowy do pokazania na elfandango.pl (karuzela, wieszak, kalendarz). */
export type FdConcert = {
  slug: string; artist: string; title: string; kicker: string; city: string; venue: string;
  date: string; day: string; month: string; weekday: string; time: string; dateLong: string;
  price: string | null; status: string; onSale: boolean; upcoming: boolean; cta: string; image: string; imageAlt: string; lead: string; url: string;
};

/** Wpis kalendarza: koncert, festiwal, warsztaty albo edukacja. */
export type FdCalItem = {
  id: string; date: string; end?: string; kind: "koncert" | "festiwal" | "warsztaty" | "edukacja";
  title: string; sub: string; place: string; href?: string; cta?: string;
};

const f = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, ...o }).format(new Date(iso));

function status(e: EventFull): string {
  if (salesEnded(e)) return "Sprzedaż online zakończona";
  if (!e.sales_open) return soonLabel(e);
  return "Bilety dostępne";
}

function toConcert(e: EventFull): FdConcert {
  const c = CONCERTS[e.slug];
  const jesse = e.series === JESSE;
  const min = e.show_prices && e.categories.length ? Math.min(...e.categories.map((x) => x.price_grosze)) : null;
  return {
    slug: e.slug,
    artist: c ? c.artistShort : ARTIST.name,
    title: c ? `${c.program}` : "Nuevo flamenco na żywo",
    kicker: c ? c.kicker : "Gitara flamenco · world music · jazz",
    city: e.venue.city,
    venue: e.venue.name,
    date: e.starts_at,
    day: f(e.starts_at, { day: "2-digit" }),
    month: f(e.starts_at, { month: "short" }).replace(".", ""),
    weekday: f(e.starts_at, { weekday: "long" }),
    time: f(e.starts_at, { hour: "2-digit", minute: "2-digit" }),
    dateLong: f(e.starts_at, { day: "numeric", month: "long", year: "numeric" }),
    price: min ? `od ${zl(min)}` : null,
    status: status(e),
    onSale: e.sales_open && !salesEnded(e),
    upcoming: !e.sales_open && !salesEnded(e),
    cta: e.sales_open && !salesEnded(e) ? "Kup bilet" : "Zobacz koncert",
    image: c ? c.square : "/img/jesse-cook-1x1.jpg",
    imageAlt: c ? `${c.artistShort} na scenie` : "Jesse Cook z gitarą flamenco",
    lead: c ? c.lead : `Kanadyjski mistrz nuevo flamenco ${jesse ? "– jedyne koncerty w Polsce w 2027 roku" : ""}. Gitara flamenco, rumba, jazz i rytmy z całego świata.`,
    url: `${LINK.shop}/${e.slug}`,
  };
}

export async function fdConcerts(): Promise<FdConcert[]> {
  const [jesse, others] = await Promise.all([getEvents().catch(() => [] as EventFull[]), getOtherEvents().catch(() => [] as EventFull[])]);
  const now = Date.now() - 6 * 3600e3;
  return [...jesse, ...others.filter((o) => CONCERTS[o.slug])]
    .filter((e) => new Date(e.starts_at).getTime() >= now)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .map(toConcert);
}

export function fdCalendar(concerts: FdConcert[]): FdCalItem[] {
  const items: FdCalItem[] = concerts.map((c) => ({
    id: `c-${c.slug}`, date: c.date, kind: "koncert", title: `${c.artist} – ${c.title}`, sub: `${c.venue}, ${c.city} · godz. ${c.time}`,
    place: c.city, href: c.url, cta: c.cta,
  }));
  for (const d of FESTIVAL.days) {
    for (const it of d.items) {
      const iso = new Date(`${d.date}T${it.time}:00+01:00`).toISOString();
      items.push({
        id: `f-${d.date}-${it.time}`, date: iso, kind: it.kind === "koncert" ? "festiwal" : "warsztaty",
        title: `${it.title} – ${it.subtitle}`, sub: `${PLACES[it.place].name} · godz. ${it.time}${it.end ? `–${it.end}` : ""}`,
        place: "Wrocław", href: "#festiwal",
      });
    }
  }
  for (const p of ADVENTURE.paths) {
    const start = p.id === "taniec" ? "2025-10-15" : p.id === "kino" ? "2025-10-20" : "2025-10-21";
    items.push({ id: `a-${p.id}`, date: new Date(`${start}T12:00:00+02:00`).toISOString(), end: "2025-12-05", kind: "edukacja", title: `${ADVENTURE.name}: ${p.title}`, sub: `${PLACES[p.place].name} · ${p.dates}`, place: "Wrocław", href: "#przygoda" });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date));
}
