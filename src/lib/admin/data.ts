import "server-only";
import { db } from "../db";

export type Stats = {
  capacity: number; available: number; in_cart: number; reserved?: number; sold_online: number; group_confirmed: number; group_option: number;
  partner: number; partner_sold: number; blocked: number; revenue_online: number; revenue_group: number; orders_paid: number;
  conflicts: number; partner_revenue: number;
  by_category: { code: string; name: string; price: number; capacity: number; sold: number; available: number }[];
  sales_by_day: { day: string; tickets: number; revenue: number }[];
};

export type AdminEvent = { id: string; slug: string; title: string; starts_at: string; doors_at: string | null; collector_enabled: boolean; sales_open: boolean; show_prices: boolean; sales_from: string | null; sales_end: string | null; price_change_at: string | null; reduced_enabled: boolean; reduced_info: string | null; entry_note: string | null; venue: { name: string; hall: string; city: string; layout: { levels: { id: string; name: string; stage: [number, number, number, number]; stageLabel?: string }[]; seatRadius: number; generalAdmission?: boolean } }; categories: { code: string; name: string; price_grosze: number; next_price_grosze: number | null; reduced_price_grosze: number | null; color: string; sort: number }[] };

export async function adminEvents(): Promise<AdminEvent[]> {
  await db().rpc("apply_price_changes");
  const { data, error } = await db()
    .from("events")
    .select("id,slug,title,starts_at,doors_at,collector_enabled,sales_open,show_prices,sales_from,sales_end,price_change_at,reduced_enabled,reduced_info,entry_note,venue:venues(name,hall,city,layout),categories:price_categories(code,name,price_grosze,next_price_grosze,reduced_price_grosze,color,sort)")
    .order("starts_at");
  if (error) throw error;
  return (data as unknown as AdminEvent[]).map((e) => ({ ...e, categories: [...e.categories].sort((a, b) => a.sort - b.sort) }));
}

export async function eventStats(eventId: string): Promise<Stats> {
  await db().rpc("expire_stale_orders");
  const { data, error } = await db().rpc("admin_event_stats", { p_event_id: eventId });
  if (error) throw error;
  return data as Stats;
}

export const ORDER_STATUS: Record<string, string> = {
  pending: "Oczekuje na płatność", paid: "Opłacone", expired: "Wygasłe", cancelled: "Anulowane", refunded: "Zwrócone", conflict: "Konflikt – do zwrotu",
};
export const SOURCE: Record<string, string> = { online: "Online", group: "Grupa", reservation: "Rezerwacja 24 h" };

export type OrderRow = {
  id: string; ref: string; status: string; source: string; email: string; full_name: string; total_grosze: number; created_at: string; paid_at: string | null;
  event: { slug: string; venue: { city: string } }; items: { count: number }[];
};

export async function listOrders(f: { event?: string; status?: string; source?: string; q?: string; page?: number }) {
  const size = 50, page = Math.max(1, f.page ?? 1);
  let q = db()
    .from("orders")
    .select("id,ref,status,source,email,full_name,total_grosze,created_at,paid_at,event:events!inner(slug,venue:venues(city)),items:order_items(count)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * size, page * size - 1);
  if (f.event) q = q.eq("event.slug", f.event);
  if (f.status) q = q.eq("status", f.status);
  if (f.source) q = q.eq("source", f.source);
  const term = (f.q ?? "").trim().replace(/[,()*%\\]/g, " ").trim();
  if (term) {
    if (/^[0-9a-f]{6,8}$/i.test(term)) q = q.or(`ref.like.${term.toUpperCase()}%,email.ilike.%${term}%`);
    else q = q.or(`email.ilike.%${term}%,full_name.ilike.%${term}%,phone.ilike.%${term}%`);
  }
  const { data, error, count } = await q;
  if (error) throw error;
  return { rows: data as unknown as OrderRow[], total: count ?? 0, page, pages: Math.max(1, Math.ceil((count ?? 0) / size)) };
}

export type OrderDetail = {
  id: string; ref: string; public_token: string; status: string; source: string; email: string; full_name: string; phone: string | null;
  marketing_consent: boolean; total_grosze: number; provider: string | null; provider_payment_id: string | null; created_at: string;
  paid_at: string | null; emailed_at: string | null; cancelled_at: string | null; expires_at: string; reservation?: boolean; reservation_note?: string | null; delivery?: string; shipping_grosze?: number; collector_fee_grosze?: number; ship_name?: string | null; ship_phone?: string | null; ship_street?: string | null; ship_postcode?: string | null; ship_city?: string | null; ship_locker?: string | null; shipped_at?: string | null; tracking_no?: string | null; admin_note: string | null; allocation_id: string | null;
  invoice_requested: boolean; buyer_type: string | null; buyer_nip: string | null; buyer_name: string | null; buyer_street: string | null; buyer_postcode: string | null; buyer_city: string | null;
  doc_type: "par" | "fas" | null; doc_status: string; doc_number: string | null; doc_error: string | null; doc_attempts: number; doc_issued_at: string | null; doc_emailed_at: string | null; doc_firmino_id: number | null;
  event: { slug: string; title: string; starts_at: string; venue: { city: string; name: string } };
  items: { seat_id: number; category_name: string; price_grosze: number; seat: { section: string; row_label: string; number: number } }[];
  tickets: { id: string; seat_id: number; status: string; used_at: string | null; used_by: string | null }[];
};

export async function getOrder(id: string): Promise<OrderDetail | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data, error } = await db()
    .from("orders")
    .select("id,ref,public_token,status,source,reservation,reservation_note,delivery,shipping_grosze,collector_fee_grosze,ship_name,ship_phone,ship_street,ship_postcode,ship_city,ship_locker,shipped_at,tracking_no,email,full_name,phone,marketing_consent,total_grosze,provider,provider_payment_id,created_at,paid_at,emailed_at,cancelled_at,expires_at,admin_note,allocation_id,invoice_requested,buyer_type,buyer_nip,buyer_name,buyer_street,buyer_postcode,buyer_city,doc_type,doc_status,doc_number,doc_error,doc_attempts,doc_issued_at,doc_emailed_at,doc_firmino_id,event:events(slug,title,starts_at,venue:venues(city,name)),items:order_items(seat_id,category_name,price_grosze,seat:seats(section,row_label,number)),tickets(id,seat_id,status,used_at,used_by)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as OrderDetail | null;
}

/** Historia zmian zamówienia z dziennika panelu (najnowsze pierwsze). */
export async function orderHistory(orderId: string) {
  const { data } = await db().from("audit_log").select("at,user_email,action,details").eq("entity", "order").eq("entity_id", orderId).order("at", { ascending: false }).limit(100);
  return (data ?? []) as { at: string; user_email: string | null; action: string; details: Record<string, unknown> | null }[];
}

export async function paymentEvents(orderId: string) {
  const { data } = await db().from("payment_events").select("provider,external_id,received_at,payload").eq("order_id", orderId).order("received_at");
  return (data ?? []) as { provider: string; external_id: string | null; received_at: string; payload: unknown }[];
}

export type Kind = "group" | "partner" | "blocked";
export const KIND: Record<Kind, { list: string; one: string; path: string }> = {
  group: { list: "Rezerwacje grupowe", one: "Rezerwacja grupowa", path: "grupy" },
  partner: { list: "Pule dla bileterii", one: "Pula bileterii", path: "pule" },
  blocked: { list: "Blokady miejsc", one: "Blokada", path: "blokady" },
};
export const ALLOC_STATUS: Record<string, Record<string, string>> = {
  group: { active: "Wstępna", confirmed: "Potwierdzona – bilety wystawione", released: "Zamknięta" },
  partner: { active: "Aktywna", confirmed: "Aktywna", released: "Zamknięta" },
  blocked: { active: "Aktywna", confirmed: "Aktywna", released: "Zdjęta" },
};

export type Allocation = {
  id: string; event_id: string; kind: Kind; name: string; organization: string | null; nip: string | null;
  contact_name: string | null; contact_email: string | null; contact_phone: string | null; status: "active" | "confirmed" | "released";
  option_until: string | null; discount_pct: number; payment_method: string | null; paid: boolean; order_id: string | null;
  delivery: "email" | "paczkomat" | "kurier" | "odbior"; ship_street: string | null; ship_postcode: string | null; ship_city: string | null; ship_locker: string | null;
  reported_revenue_grosze: number; notes: string | null; created_at: string; updated_at: string;
};
export type AllocationRow = Allocation & { event_slug: string; event_city: string; event_starts_at: string; seats: number; ext_sold: number; value_grosze: number };

export async function listAllocations(kind: Kind): Promise<AllocationRow[]> {
  await db().rpc("expire_stale_orders");
  const { data, error } = await db().rpc("admin_allocations", { p_kind: kind });
  if (error) throw error;
  return data as AllocationRow[];
}

export async function getAllocation(id: string): Promise<AllocationRow | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data: a } = await db().from("allocations").select("kind").eq("id", id).maybeSingle();
  if (!a) return null;
  return (await listAllocations(a.kind as Kind)).find((x) => x.id === id) ?? null;
}

export type AllocSeat = { seat_id: number; ext_sold: boolean; status: string; seat: { level: string; section: string; row_label: string; number: number }; cat: { code: string; name: string; price_grosze: number } };

/** Miejsca przydziału (stronicowane po 1000, bo tyle zwraca Supabase na raz). */
export async function allocationSeats(id: string): Promise<AllocSeat[]> {
  const out: AllocSeat[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db()
      .from("event_seats")
      .select("seat_id,ext_sold,status,seat:seats(level,section,row_label,number),cat:price_categories(code,name,price_grosze)")
      .eq("allocation_id", id)
      .order("seat_id")
      .range(from, from + 999);
    if (error) throw error;
    out.push(...(data as unknown as AllocSeat[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function listUsers() {
  const { data, error } = await db().from("admin_users").select("id,email,name,role,active,created_at,last_login_at,locked_until").order("created_at");
  if (error) throw error;
  return data as { id: string; email: string; name: string; role: "admin" | "staff"; active: boolean; created_at: string; last_login_at: string | null; locked_until: string | null }[];
}

export async function auditLog(limit = 200) {
  const { data, error } = await db().from("audit_log").select("id,user_email,action,entity,entity_id,details,at").order("at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data as { id: number; user_email: string | null; action: string; entity: string | null; entity_id: string | null; details: unknown; at: string }[];
}


export async function getPlan(eventId: string) {
  const [rows, daily, ev] = await Promise.all([
    db().from("sales_plan").select("target_date,tickets,revenue_grosze,note").eq("event_id", eventId).order("target_date"),
    db().rpc("admin_sales_daily", { p_event_id: eventId }),
    db().from("events").select("sales_start").eq("id", eventId).single(),
  ]);
  if (rows.error) throw rows.error;
  if (daily.error) throw daily.error;
  return {
    rows: (rows.data ?? []).map((r) => ({ date: r.target_date as string, tickets: r.tickets as number, revenue_grosze: Number(r.revenue_grosze), note: r.note as string | null })),
    daily: (daily.data as { day: string; ch: "online" | "group" | "partner"; t: number; r: number }[]).map((d) => ({ ...d, t: Number(d.t), r: Number(d.r) })),
    salesStart: (ev.data?.sales_start as string | null) ?? null,
  };
}

export type Entry = {
  id: string; code: string; used_at: string; used_by: string | null;
  seat: { section: string; row_label: string; number: number };
  order: { id: string; ref: string; full_name: string };
};

/** Wejścia na koncert (zeskanowane bilety), najnowsze pierwsze + liczba wszystkich ważnych biletów. */
export async function listEntries(slug: string): Promise<{ rows: Entry[]; total: number }> {
  const rows: Entry[] = [];
  // Supabase zwraca maks. 1000 wierszy, a sala ma więcej miejsc
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from("tickets")
      .select("id,code,used_at,used_by,seat:seats(section,row_label,number),order:orders(id,ref,full_name),event:events!inner(slug)")
      .eq("event.slug", slug).eq("status", "used").order("used_at", { ascending: false }).order("id").range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as unknown as Entry[]));
    if (data.length < 1000) break;
  }
  const { count, error } = await db().from("tickets").select("id,event:events!inner(slug)", { count: "exact", head: true }).eq("event.slug", slug).neq("status", "void");
  if (error) throw error;
  return { rows, total: count ?? 0 };
}
