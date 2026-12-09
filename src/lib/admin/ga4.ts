import "server-only";
import { createSign } from "node:crypto";

/**
 * Google Analytics 4 Data API – odczyt raportów dla panelu.
 * Konto usługi (service account) z rolą „Wyświetlający” w usłudze GA4.
 * Zmienne: GA4_CREDENTIALS (cały plik JSON klucza, ewentualnie w base64), GA4_PROPERTY_ID.
 */

type Creds = { client_email: string; private_key: string };
const API = "https://analyticsdata.googleapis.com/v1beta";
const TTL = 5 * 60_000;

export const GA4_PROPERTY_ID = process.env.GA4_PROPERTY_ID || "568421170";

function creds(): Creds | null {
  const raw = process.env.GA4_CREDENTIALS?.trim();
  if (!raw) return null;
  try {
    const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const c = JSON.parse(json) as Creds;
    if (!c.client_email || !c.private_key) return null;
    return { client_email: c.client_email, private_key: c.private_key.replace(/\\n/g, "\n") };
  } catch {
    return null;
  }
}

export const ga4Configured = () => creds() != null;
export const ga4ServiceEmail = () => creds()?.client_email ?? null;

const b64u = (s: string | Buffer) => Buffer.from(s).toString("base64url");
let token: { v: string; exp: number } | null = null;
let pending: Promise<string> | null = null;

/** Jeden token na wszystkie równoległe raporty. */
function accessToken(): Promise<string> {
  if (token && token.exp > Date.now() + 60_000) return Promise.resolve(token.v);
  pending ??= fetchToken().finally(() => { pending = null; });
  return pending;
}

async function fetchToken(): Promise<string> {
  const c = creds();
  if (!c) throw new Error("GA4_NOT_CONFIGURED");
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64u(JSON.stringify({ iss: c.client_email, scope: "https://www.googleapis.com/auth/analytics.readonly", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = createSign("RSA-SHA256").update(`${head}.${body}`).sign(c.private_key).toString("base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${body}.${sig}` }),
    cache: "no-store",
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Google odrzucił logowanie konta usługi: ${j.error_description || j.error || r.status}`);
  token = { v: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return token.v;
}

type GaRow = { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] };
export type Row = { d: string[]; m: number[] };

async function call(path: string, body: object): Promise<Row[]> {
  const r = await fetch(`${API}/properties/${GA4_PROPERTY_ID}:${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${await accessToken()}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || `GA4 ${r.status}`);
  return ((j.rows ?? []) as GaRow[]).map((x) => ({ d: (x.dimensionValues ?? []).map((v) => v.value), m: (x.metricValues ?? []).map((v) => Number(v.value)) }));
}

export type Range = { from: string; to: string; prevFrom: string; prevTo: string; days: number };

/** Zakres dat w strefie Warszawy; poprzedni okres tej samej długości tuż przed nim. */
export function makeRange(from: string, to: string): Range {
  const d = (s: string) => new Date(s + "T12:00:00Z");
  const iso = (x: Date) => x.toISOString().slice(0, 10);
  const days = Math.round((d(to).getTime() - d(from).getTime()) / 86_400_000) + 1;
  const pt = new Date(d(from).getTime() - 86_400_000);
  const pf = new Date(pt.getTime() - (days - 1) * 86_400_000);
  return { from, to, prevFrom: iso(pf), prevTo: iso(pt), days };
}

export const FUNNEL = ["view_item", "add_to_cart", "begin_checkout", "purchase"] as const;
const funnelFilter = { filter: { fieldName: "eventName", inListFilter: { values: [...FUNNEL] } } };

export type Report = {
  totals: { cur: number[]; prev: number[] }; // users, sessions, purchases, revenue (zł), engagementRate
  funnel: Record<string, { users: number; events: number }>;
  daily: { day: string; sessions: number; purchases: number; revenue: number }[];
  sources: Row[]; cities: Row[]; devices: Row[]; items: Row[];
  byVariant: Row[] | null; byTheme: Row[] | null;
  realtime: number | null;
  errors: string[];
  fetchedAt: string;
};

const memo = new Map<string, { at: number; v: Report }>();

export async function ga4Report(range: Range, fresh = false): Promise<Report> {
  const key = `${range.from}|${range.to}`;
  const hit = memo.get(key);
  if (!fresh && hit && Date.now() - hit.at < TTL) return hit.v;

  const dr = [{ startDate: range.from, endDate: range.to }];
  const top = (dim: string) => ({ dateRanges: dr, dimensions: [{ name: dim }], metrics: [{ name: "sessions" }, { name: "ecommercePurchases" }, { name: "purchaseRevenue" }], orderBys: [{ metric: { metricName: "sessions" }, desc: true }], limit: 10 });
  const byDim = (dim: string) => ({ dateRanges: dr, dimensions: [{ name: dim }, { name: "eventName" }], metrics: [{ name: "eventCount" }, { name: "totalUsers" }, { name: "purchaseRevenue" }], dimensionFilter: funnelFilter, limit: 100 });

  const jobs = {
    totals: call("runReport", { dateRanges: [{ ...dr[0], name: "cur" }, { startDate: range.prevFrom, endDate: range.prevTo, name: "prev" }], metrics: ["totalUsers", "sessions", "ecommercePurchases", "purchaseRevenue", "engagementRate"].map((name) => ({ name })) }),
    funnel: call("runReport", { dateRanges: dr, dimensions: [{ name: "eventName" }], metrics: [{ name: "totalUsers" }, { name: "eventCount" }], dimensionFilter: funnelFilter }),
    daily: call("runReport", { dateRanges: dr, dimensions: [{ name: "date" }], metrics: [{ name: "sessions" }, { name: "ecommercePurchases" }, { name: "purchaseRevenue" }], orderBys: [{ dimension: { dimensionName: "date" } }], limit: 400 }),
    sources: call("runReport", top("sessionSourceMedium")),
    cities: call("runReport", top("city")),
    devices: call("runReport", top("deviceCategory")),
    items: call("runReport", { dateRanges: dr, dimensions: [{ name: "itemName" }], metrics: [{ name: "itemsViewed" }, { name: "itemsAddedToCart" }, { name: "itemsPurchased" }, { name: "itemRevenue" }], limit: 20 }),
    byVariant: call("runReport", byDim("customEvent:ab_variant")),
    byTheme: call("runReport", byDim("customEvent:site_theme")),
    realtime: call("runRealtimeReport", { metrics: [{ name: "activeUsers" }] }),
  };
  const names = Object.keys(jobs) as (keyof typeof jobs)[];
  const res = await Promise.allSettled(Object.values(jobs));
  const got = Object.fromEntries(names.map((n, i) => [n, res[i].status === "fulfilled" ? (res[i] as PromiseFulfilledResult<Row[]>).value : null])) as Record<keyof typeof jobs, Row[] | null>;
  const errors = [...new Set(res.flatMap((r, i) => (r.status === "rejected" ? [`${names[i]}: ${(r.reason as Error).message}`] : [])))];
  if (errors.length === names.length) throw new Error(errors[0].replace(/^\w+: /, ""));

  // Przy dwóch zakresach GA dokłada wymiar dateRange jako ostatni.
  const tot = (name: string) => got.totals?.find((r) => r.d.at(-1) === name)?.m ?? [0, 0, 0, 0, 0];
  const funnel = Object.fromEntries(FUNNEL.map((e) => {
    const r = got.funnel?.find((x) => x.d[0] === e);
    return [e, { users: r?.m[0] ?? 0, events: r?.m[1] ?? 0 }];
  }));
  const daily = fillDays(range, got.daily ?? []);

  const v: Report = {
    totals: { cur: tot("cur"), prev: tot("prev") },
    funnel, daily,
    sources: got.sources ?? [], cities: got.cities ?? [], devices: got.devices ?? [], items: got.items ?? [],
    byVariant: got.byVariant, byTheme: got.byTheme,
    realtime: got.realtime ? (got.realtime[0]?.m[0] ?? 0) : null,
    errors,
    fetchedAt: new Date().toISOString(),
  };
  memo.set(key, { at: Date.now(), v });
  return v;
}

function fillDays(range: Range, rows: Row[]) {
  const by = new Map(rows.map((r) => [`${r.d[0].slice(0, 4)}-${r.d[0].slice(4, 6)}-${r.d[0].slice(6, 8)}`, r.m]));
  const out: Report["daily"] = [];
  for (let t = new Date(range.from + "T12:00:00Z"); t <= new Date(range.to + "T12:00:00Z"); t = new Date(t.getTime() + 86_400_000)) {
    const day = t.toISOString().slice(0, 10);
    const m = by.get(day) ?? [0, 0, 0];
    out.push({ day, sessions: m[0], purchases: m[1], revenue: m[2] });
  }
  return out;
}

/** Wiersze (wymiar, eventName) → tabela lejka per wartość wymiaru. */
export function pivotFunnel(rows: Row[]) {
  const map = new Map<string, Record<string, number> & { revenue: number }>();
  for (const r of rows) {
    const k = r.d[0] || "(not set)";
    const o = map.get(k) ?? ({ revenue: 0 } as Record<string, number> & { revenue: number });
    o[r.d[1]] = r.m[1]; // użytkownicy
    if (r.d[1] === "purchase") { o.purchaseEvents = r.m[0]; o.revenue = r.m[2]; }
    map.set(k, o);
  }
  return [...map.entries()].map(([key, o]) => ({ key, view: o.view_item ?? 0, cart: o.add_to_cart ?? 0, checkout: o.begin_checkout ?? 0, purchase: o.purchaseEvents ?? 0, buyers: o.purchase ?? 0, revenue: o.revenue }));
}
