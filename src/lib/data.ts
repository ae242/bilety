import "server-only";
import { db } from "./db";

export type Venue = {
  id: string; slug: string; name: string; hall: string; street: string | null; postal_code: string | null; city: string;
  layout: { levels: { id: string; name: string; stage: [number, number, number, number]; stageLabel?: string }[]; seatRadius: number };
};
export type Category = { code: string; name: string; description: string | null; price_grosze: number; color: string; next_price_grosze?: number | null; reduced_price_grosze?: number | null };
export type EventFull = {
  id: string; slug: string; title: string; description: string | null; starts_at: string; doors_at: string | null; collector_enabled?: boolean;
  sales_open: boolean; sales_start?: string | null; max_per_order: number; hold_minutes: number; venue: Venue; categories: Category[];
  /** false = ceny ukryte („sprzedaż wkrótce”): price_grosze w kategoriach jest wtedy 0 i nie trafia na stronę. */
  show_prices: boolean;
  /** Cykl koncertów: 'jesse-cook' (strona główna) albo inny artysta („Inne koncerty”). */
  series: string;
  /** Koniec sprzedaży online (null = do rozpoczęcia koncertu). */
  sales_end: string | null;
  /** Początek sprzedaży online (null = od włączenia sprzedaży). Póki nie minie, `sales_open` jest false. */
  sales_from: string | null;
  /** Od kiedy obowiązują ceny `next_price_grosze` w kategoriach (np. koniec przedsprzedaży). */
  price_change_at: string | null;
  /** Przełącznik „Sprzedaż otwarta” z panelu – bez uwzględnienia dat. */
  sales_switch: boolean;
  /** Bilety ulgowe w sprzedaży online (ceny ulgowe w kategoriach) i kto ma do nich prawo. */
  reduced_enabled: boolean;
  reduced_info: string | null;
  /** Ostatnia zmiana informacji ważnych dla kupujących (sprzedaż, ceny, ulgi) – z wyzwalacza w bazie. */
  info_updated_at?: string | null;
};
export type EventVenueLayout = Venue["layout"] & { generalAdmission?: boolean };
export const isGaEvent = (e: EventFull) => !!(e.venue.layout as EventVenueLayout).generalAdmission;
export const salesEnded = (e: EventFull) => !!e.sales_end && Date.now() >= new Date(e.sales_end).getTime();
export const JESSE = "jesse-cook";
/** Sprzedaż włączona, ale jej początek jeszcze nie nadszedł. */
export const salesNotStarted = (e: EventFull) => e.sales_switch && !!e.sales_from && Date.now() < new Date(e.sales_from).getTime();
const fmtWhen = (iso: string, withTime = true) => {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long", year: "numeric" }).format(d);
  return withTime ? `${day}, godz. ${new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" }).format(d)}` : day;
};
/** „Sprzedaż od 15 stycznia 2027, 10:00” albo „Sprzedaż wkrótce”. */
export const soonLabel = (e: EventFull) => (salesNotStarted(e) ? `Sprzedaż od ${fmtWhen(e.sales_from!)}` : "Sprzedaż wkrótce");
/** Data i godzina w czasie polskim, np. „20 lutego 2027, 23:59”. */
export const whenPl = fmtWhen;
/** Zaplanowana zmiana ceny, widoczna dla klientów (tylko przy pokazanych cenach). */
export function priceChange(e: EventFull): { at: string; cats: { name: string; from: number; to: number }[] } | null {
  if (!e.show_prices || !e.price_change_at || Date.now() >= new Date(e.price_change_at).getTime()) return null;
  // zmiana po końcu sprzedaży online nigdy nie zacznie obowiązywać – nie pokazujemy jej
  if (e.sales_end && new Date(e.price_change_at).getTime() >= new Date(e.sales_end).getTime()) return null;
  const cats = e.categories.filter((c) => c.next_price_grosze != null && c.next_price_grosze !== c.price_grosze).map((c) => ({ name: c.name, from: c.price_grosze, to: c.next_price_grosze! }));
  return cats.length ? { at: e.price_change_at, cats } : null;
}

const SELECT = "id,slug,title,description,starts_at,doors_at,collector_enabled,sales_open,show_prices,sales_start,sales_end,sales_from,price_change_at,reduced_enabled,reduced_info,info_updated_at,series,max_per_order,hold_minutes,venue:venues(*),categories:price_categories(code,name,description,price_grosze,next_price_grosze,reduced_price_grosze,color,sort)";

/** Wprowadza ceny, których termin zmiany minął (cena w bazie pozostaje jedynym źródłem). */
async function applyPriceChanges() {
  const { error } = await db().rpc("apply_price_changes");
  if (error) console.error("apply_price_changes", error.message);
}

/** Wydarzenia z cyklu (domyślnie Jesse Cook); `null` = wszystkie. */
export async function getEvents(series: string | null = JESSE): Promise<EventFull[]> {
  await applyPriceChanges();
  let q = db().from("events").select(SELECT);
  if (series) q = q.eq("series", series);
  const { data, error } = await q.order("starts_at");
  if (error) throw error;
  return (data as unknown as EventFull[]).map(sortCats);
}

/** Koncerty innych artystów (sekcja „Inne koncerty”), tylko nadchodzące. */
export async function getOtherEvents(): Promise<EventFull[]> {
  await applyPriceChanges();
  const { data, error } = await db().from("events").select(SELECT).neq("series", JESSE).gte("starts_at", new Date(Date.now() - 6 * 3600e3).toISOString()).order("starts_at");
  if (error) throw error;
  return (data as unknown as EventFull[]).map(sortCats);
}

export async function getEvent(slug: string): Promise<EventFull | null> {
  await applyPriceChanges();
  const { data, error } = await db()
    .from("events")
    .select(SELECT)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data ? sortCats(data as unknown as EventFull) : null;
}

function sortCats(e: EventFull): EventFull {
  const cats = [...e.categories].sort((a, b) => ((a as { sort?: number }).sort ?? 0) - ((b as { sort?: number }).sort ?? 0));
  // Ukryte ceny nie wychodzą z serwera (ani w HTML, ani w danych dla przeglądarki).
  const hidden = e.show_prices === false;
  const sw = (e as EventFull & { sales_switch?: boolean }).sales_switch ?? e.sales_open;
  const notYet = !!e.sales_from && Date.now() < new Date(e.sales_from).getTime();
  return {
    ...e,
    sales_switch: sw,
    sales_open: sw && !notYet,
    show_prices: !hidden,
    categories: hidden ? cats.map((c) => ({ ...c, price_grosze: 0, next_price_grosze: null, reduced_price_grosze: null })) : cats,
    reduced_enabled: !hidden && e.reduced_enabled === true && cats.some((c) => c.reduced_price_grosze != null),
  };
}

export type OrderView = {
  id: string; public_token: string; status: string; source?: string; email: string; full_name: string; total_grosze: number;
  delivery?: "email" | "paczkomat" | "kurier" | "odbior"; shipping_grosze?: number; collector_fee_grosze?: number; ship_name?: string | null; ship_phone?: string | null; ship_street?: string | null; ship_postcode?: string | null; ship_city?: string | null; ship_locker?: string | null; shipped_at?: string | null; tracking_no?: string | null;
  provider: string | null; provider_payment_id: string | null; created_at: string; paid_at: string | null; emailed_at: string | null;
  event: { slug: string; title: string; starts_at: string; doors_at: string | null; entry_note?: string | null; reduced_info?: string | null; venue: Pick<Venue, "name" | "hall" | "street" | "postal_code" | "city"> };
  items: { seat_id: number; category_name: string; price_grosze: number; ticket_type?: "normal" | "reduced"; seat: { section: string; row_label: string; number: number } }[];
  tickets: { id: string; code: string; seat_id: number; status: string }[];
};

export async function getOrderByToken(token: string): Promise<OrderView | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data, error } = await db()
    .from("orders")
    .select("id,public_token,status,source,email,full_name,total_grosze,delivery,shipping_grosze,collector_fee_grosze,ship_name,ship_phone,ship_street,ship_postcode,ship_city,ship_locker,shipped_at,tracking_no,provider,provider_payment_id,created_at,paid_at,emailed_at,event:events(slug,title,starts_at,doors_at,entry_note,reduced_info,venue:venues(name,hall,street,postal_code,city)),items:order_items(seat_id,category_name,price_grosze,ticket_type,seat:seats(section,row_label,number)),tickets(id,code,seat_id,status)")
    .eq("public_token", token)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as OrderView | null;
}

export async function getOrderById(id: string): Promise<OrderView | null> {
  const { data, error } = await db().from("orders").select("public_token").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? getOrderByToken(data.public_token) : null;
}

/** Wolne miejsca wg kategorii (do statusu dostępności na stronie i w schema.org). */
export async function availability(slug: string): Promise<{ total: number; free: number; byCat: Record<string, { total: number; free: number }> }> {
  const { data, error } = await db().rpc("event_seat_state", { p_event_slug: slug });
  if (error) throw error;
  const rows = data as [number, string, string, string, number, number, number, string, number][];
  const byCat: Record<string, { total: number; free: number }> = {};
  let free = 0;
  for (const r of rows) {
    const c = (byCat[r[7]] ??= { total: 0, free: 0 });
    c.total++;
    if (r[8]) { c.free++; free++; }
  }
  return { total: rows.length, free, byCat };
}

/** Stan sprzedaży jednym zdaniem (llms.txt, artykuły). */
export function salesStatus(e: EventFull): string {
  if (salesEnded(e)) return "sprzedaż online zakończona";
  if (e.sales_open) return `sprzedaż trwa${e.sales_end ? ` (online do ${fmtWhen(e.sales_end)})` : ""}`;
  if (salesNotStarted(e)) return `sprzedaż online od ${fmtWhen(e.sales_from!)}`;
  return "sprzedaż ruszy wkrótce";
}

/** Kiedy ostatnio zmieniło się coś ważnego dla kupujących: zmiana w panelu, start sprzedaży albo nowa cena (te dwa – gdy minęły). */
export function infoChangedAt(e: EventFull): string | null {
  const now = Date.now();
  const c = [e.info_updated_at, e.sales_switch && e.sales_from && new Date(e.sales_from).getTime() <= now ? e.sales_from : null, e.price_change_at && new Date(e.price_change_at).getTime() <= now ? e.price_change_at : null]
    .filter((x): x is string => !!x).map((x) => new Date(x).getTime());
  return c.length ? new Date(Math.max(...c)).toISOString() : null;
}
