import "server-only";
import { db } from "./db";

export type Venue = {
  id: string; slug: string; name: string; hall: string; street: string | null; postal_code: string | null; city: string;
  layout: { levels: { id: string; name: string; stage: [number, number, number, number]; stageLabel?: string }[]; seatRadius: number };
};
export type Category = { code: string; name: string; description: string | null; price_grosze: number; color: string };
export type EventFull = {
  id: string; slug: string; title: string; description: string | null; starts_at: string; doors_at: string | null;
  sales_open: boolean; sales_start?: string | null; max_per_order: number; hold_minutes: number; venue: Venue; categories: Category[];
  /** false = ceny ukryte („sprzedaż wkrótce”): price_grosze w kategoriach jest wtedy 0 i nie trafia na stronę. */
  show_prices: boolean;
  /** Cykl koncertów: 'jesse-cook' (strona główna) albo inny artysta („Inne koncerty”). */
  series: string;
  /** Koniec sprzedaży online (null = do rozpoczęcia koncertu). */
  sales_end: string | null;
};
export type EventVenueLayout = Venue["layout"] & { generalAdmission?: boolean };
export const isGaEvent = (e: EventFull) => !!(e.venue.layout as EventVenueLayout).generalAdmission;
export const salesEnded = (e: EventFull) => !!e.sales_end && Date.now() >= new Date(e.sales_end).getTime();
export const JESSE = "jesse-cook";

const SELECT = "id,slug,title,description,starts_at,doors_at,sales_open,show_prices,sales_start,sales_end,series,max_per_order,hold_minutes,venue:venues(*),categories:price_categories(code,name,description,price_grosze,color,sort)";

/** Wydarzenia z cyklu (domyślnie Jesse Cook); `null` = wszystkie. */
export async function getEvents(series: string | null = JESSE): Promise<EventFull[]> {
  let q = db().from("events").select(SELECT);
  if (series) q = q.eq("series", series);
  const { data, error } = await q.order("starts_at");
  if (error) throw error;
  return (data as unknown as EventFull[]).map(sortCats);
}

/** Koncerty innych artystów (sekcja „Inne koncerty”), tylko nadchodzące. */
export async function getOtherEvents(): Promise<EventFull[]> {
  const { data, error } = await db().from("events").select(SELECT).neq("series", JESSE).gte("starts_at", new Date(Date.now() - 6 * 3600e3).toISOString()).order("starts_at");
  if (error) throw error;
  return (data as unknown as EventFull[]).map(sortCats);
}

export async function getEvent(slug: string): Promise<EventFull | null> {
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
  return { ...e, show_prices: e.show_prices !== false, categories: e.show_prices === false ? cats.map((c) => ({ ...c, price_grosze: 0 })) : cats };
}

export type OrderView = {
  id: string; public_token: string; status: string; source?: string; email: string; full_name: string; total_grosze: number;
  provider: string | null; provider_payment_id: string | null; created_at: string; paid_at: string | null; emailed_at: string | null;
  event: { slug: string; title: string; starts_at: string; doors_at: string | null; venue: Pick<Venue, "name" | "hall" | "street" | "postal_code" | "city"> };
  items: { seat_id: number; category_name: string; price_grosze: number; seat: { section: string; row_label: string; number: number } }[];
  tickets: { id: string; code: string; seat_id: number; status: string }[];
};

export async function getOrderByToken(token: string): Promise<OrderView | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data, error } = await db()
    .from("orders")
    .select("id,public_token,status,source,email,full_name,total_grosze,provider,provider_payment_id,created_at,paid_at,emailed_at,event:events(slug,title,starts_at,doors_at,venue:venues(name,hall,street,postal_code,city)),items:order_items(seat_id,category_name,price_grosze,seat:seats(section,row_label,number)),tickets(id,code,seat_id,status)")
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
