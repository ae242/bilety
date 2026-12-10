import "server-only";
import { db } from "./db";

/**
 * MailerLite (newsletter Fandango Polska). Wysyłkę i treści prowadzi się w MailerLite,
 * tu tylko dopisujemy subskrybentów (formularz na elfandango.pl, zgoda przy zakupie) i czytamy statystyki do panelu.
 * Klucz: MAILERLITE_API_KEY (MailerLite → Integracje → API). Brak klucza = integracja wyłączona, nic się nie psuje.
 */
const API = "https://connect.mailerlite.com/api";
const key = () => process.env.MAILERLITE_API_KEY?.trim().replace(/^["']|["']$/g, "") || null;
export const mailerliteConfigured = () => !!key();

/** Nazwy grup w MailerLite. */
export const ML_GROUP_SITE = "Strona elfandango.pl";
const SERIES_GROUP: Record<string, string> = { "jesse-cook": "Kupujący – Jesse Cook", restecki: "Kupujący – Piotr Restecki" };
export const buyersGroup = (series: string) => SERIES_GROUP[series] ?? "Kupujący – inne koncerty";

export class MailerLiteError extends Error {}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const k = key();
  if (!k) throw new MailerLiteError("MAILERLITE_NOT_CONFIGURED");
  const r = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${k}`, "Content-Type": "application/json", Accept: "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
  const text = await r.text();
  const j = text ? JSON.parse(text) : {};
  if (!r.ok) throw new MailerLiteError(`MailerLite ${r.status}: ${(j.message ?? text).toString().slice(0, 200)}`);
  return j as T;
}

export type MlGroup = { id: string; name: string; active_count: number; unconfirmed_count?: number; unsubscribed_count?: number; created_at?: string };
export type MlSubscriber = { id: string; email: string; status: string; created_at: string; fields?: { name?: string | null } };

const groupCache = new Map<string, string>();

/** Id grupy o tej nazwie (zakłada ją, gdy jej nie ma). */
export async function groupId(name: string): Promise<string> {
  const hit = groupCache.get(name);
  if (hit) return hit;
  const found = await call<{ data: MlGroup[] }>(`/groups?limit=100&filter[name]=${encodeURIComponent(name)}`);
  let g = found.data.find((x) => x.name === name);
  if (!g) g = (await call<{ data: MlGroup }>("/groups", { method: "POST", body: JSON.stringify({ name }) })).data;
  groupCache.set(name, g.id);
  return g.id;
}

/**
 * Dodaje (albo uzupełnia) subskrybenta jako aktywnego i przypisuje go do grupy.
 * Potwierdzenie zapisu z formularza robimy sami (lib/newsletter.ts), więc w MailerLite double opt-in dla API jest wyłączony.
 * Ponowny zapis (np. po wypisaniu) wymaga nowej zgody – z formularza z potwierdzeniem albo z zamówienia.
 */
export async function subscribe(p: { email: string; name?: string | null; group: string; ip?: string | null; source: string; optedInAt?: Date }) {
  const gid = await groupId(p.group);
  const fmt = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);
  const now = fmt(new Date());
  return call<{ data: MlSubscriber }>("/subscribers", {
    method: "POST",
    body: JSON.stringify({
      email: p.email,
      fields: { ...(p.name ? { name: p.name } : {}) },
      groups: [gid],
      ...(p.ip ? { ip_address: p.ip, optin_ip: p.ip } : {}),
      status: "active",
      subscribed_at: fmt(p.optedInAt ?? new Date()),
      opted_in_at: now,
    }),
  });
}

/** Po opłaceniu zamówienia: kupujący ze zgodą marketingową trafia do grupy kupujących danego cyklu koncertów. */
export async function syncOrderToMailerLite(orderId: string) {
  if (!mailerliteConfigured()) return;
  const { data, error } = await db().from("orders").select("email,full_name,marketing_consent,event:events(series)").eq("id", orderId).maybeSingle();
  if (error || !data || !data.marketing_consent) return;
  const ev = data.event as unknown as { series: string } | null;
  await subscribe({ email: data.email, name: data.full_name, group: buyersGroup(ev?.series ?? ""), source: "zakup" });
}

/** Dane do zakładki Newsletter w panelu. */
export async function newsletterOverview() {
  const [groups, subs] = await Promise.all([
    call<{ data: MlGroup[] }>("/groups?limit=100&sort=name"),
    call<{ data: MlSubscriber[] }>("/subscribers?limit=15"),
  ]);
  return { groups: groups.data, recent: subs.data };
}

/** Wszystkie opłacone zamówienia ze zgodą marketingową → grupy kupujących (np. zgody sprzed integracji). */
export async function syncAllConsents(): Promise<{ done: number; failed: number }> {
  const { data, error } = await db().from("orders").select("id").eq("status", "paid").eq("marketing_consent", true);
  if (error) throw error;
  let done = 0, failed = 0;
  for (const o of data ?? []) {
    try { await syncOrderToMailerLite(o.id); done++; } catch (e) { failed++; console.error("MailerLite sync", o.id, (e as Error).message); }
  }
  return { done, failed };
}

/** Usuwa z konta MailerLite niepotwierdzonych subskrybentów danej grupy (np. zapisy botów ze starego formularza). */
export async function deleteUnconfirmed(groupIdValue: string): Promise<number> {
  let n = 0;
  for (let round = 0; round < 20; round++) {
    const page = await call<{ data: MlSubscriber[] }>(`/groups/${encodeURIComponent(groupIdValue)}/subscribers?filter[status]=unconfirmed&limit=100`);
    if (!page.data.length) break;
    for (const s of page.data) { await call(`/subscribers/${s.id}`, { method: "DELETE" }); n++; }
  }
  return n;
}
