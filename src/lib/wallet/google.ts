import "server-only";
import { createSign } from "node:crypto";
import type { OrderView } from "../data";
import { env } from "../env";
import { isGa } from "../format";

/**
 * Google Wallet – bilety na wydarzenie (Event tickets).
 * Klasa = koncert, obiekt = jeden bilet z tym samym kodem QR co w PDF (skaner działa bez zmian).
 * Klasy i obiekty tworzymy przez REST API kontem serwisowym, a link „Zapisz w Portfelu Google”
 * to krótki podpisany JWT z samymi identyfikatorami obiektów.
 */
const API = "https://walletobjects.googleapis.com/walletobjects/v1";

function cfg() {
  const clean = (v?: string) => v?.trim().replace(/^["']|["']$/g, "").trim() || undefined;
  const issuer = clean(process.env.GOOGLE_WALLET_ISSUER_ID);
  let email = clean(process.env.GOOGLE_WALLET_SA_EMAIL);
  let key = clean(process.env.GOOGLE_WALLET_SA_KEY);
  // można też wkleić cały plik JSON klucza konta serwisowego
  if (key?.startsWith("{")) { try { const j = JSON.parse(key); key = j.private_key; email = email ?? j.client_email; } catch { /* zły JSON */ } }
  key = key?.replace(/\\n/g, "\n");
  return issuer && email && key ? { issuer, email, key } : null;
}
export const googleWalletConfigured = () => !!cfg();

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64url");
function signJwt(claims: Record<string, unknown>, key: string): string {
  const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64u(JSON.stringify(claims));
  const sig = createSign("RSA-SHA256").update(`${head}.${body}`).sign(key);
  return `${head}.${body}.${b64u(sig)}`;
}

let token: { value: string; exp: number } | null = null;
async function accessToken(): Promise<string> {
  const c = cfg()!;
  if (token && token.exp > Date.now() + 60_000) return token.value;
  const now = Math.floor(Date.now() / 1000);
  const assertion = signJwt({ iss: c.email, scope: "https://www.googleapis.com/auth/wallet_object.issuer", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }, c.key);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }), signal: AbortSignal.timeout(10000),
  });
  const j = (await r.json()) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!r.ok || !j.access_token) throw new Error(`Google Wallet: logowanie konta serwisowego nie powiodło się – ${j.error_description ?? r.status}`);
  token = { value: j.access_token, exp: Date.now() + (j.expires_in ?? 3600) * 1000 };
  return token.value;
}

async function api(method: "GET" | "POST" | "PUT" | "PATCH", path: string, body?: unknown): Promise<{ status: number; json: unknown }> {
  const r = await fetch(`${API}/${path}`, {
    method, headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000), cache: "no-store",
  });
  return { status: r.status, json: await r.json().catch(() => null) };
}

const pl = (value: string) => ({ defaultValue: { language: "pl-PL", value } });
const safeId = (s: string) => s.replace(/[^A-Za-z0-9._-]/g, "_");

/** Zdjęcie u góry biletu (3:1, 1032×336) – osobne dla artysty. */
function heroFor(slug: string): { uri: string; alt: string } | null {
  if (slug.startsWith("jesse-cook")) return { uri: "/img/wallet/jesse-cook-hero.jpg", alt: "Jesse Cook" };
  if (slug.startsWith("piotr-restecki")) return { uri: "/img/wallet/restecki-hero.jpg", alt: "Piotr Restecki z gitarą harfową" };
  return null;
}

/** Czas lokalny sali z przesunięciem (np. 2027-02-21T18:00:00+01:00) – Wallet pokazuje godzinę z zapisu, więc UTC dawałoby o godzinę za wcześnie. */
export function warsawIso(iso: string): string {
  const d = new Date(iso);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value]));
  const local = `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
  const off = Math.round((Date.parse(`${local}Z`) - d.getTime()) / 60_000);
  const hm = `${String(Math.floor(Math.abs(off) / 60)).padStart(2, "0")}:${String(Math.abs(off) % 60).padStart(2, "0")}`;
  return `${local}${off < 0 ? "-" : "+"}${hm}`;
}

type Ev = Pick<OrderView["event"], "slug" | "title" | "starts_at" | "doors_at" | "venue">;

function classBody(ev: Ev, id: string) {
  const site = env.siteUrl();
  return {
    id,
    issuerName: "Fandango Polska",
    reviewStatus: "UNDER_REVIEW",
    eventName: pl(ev.title),
    eventId: ev.slug,
    venue: { name: pl(`${ev.venue.name}${ev.venue.hall ? `, ${ev.venue.hall}` : ""}`), address: pl([ev.venue.street, [ev.venue.postal_code, ev.venue.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")) },
    dateTime: { start: warsawIso(ev.starts_at), ...(ev.doors_at ? { doorsOpen: warsawIso(ev.doors_at) } : {}) },
    logo: { sourceUri: { uri: `${site}/img/fandango-logo-kolor.png` }, contentDescription: pl("Fandango Polska") },
    hexBackgroundColor: "#141416",
    ...(heroFor(ev.slug) ? { heroImage: { sourceUri: { uri: `${site}${heroFor(ev.slug)!.uri}` }, contentDescription: pl(heroFor(ev.slug)!.alt) } } : {}),
    homepageUri: { uri: `${site}/${ev.slug}`, description: "Strona koncertu" },
    countryCode: "PL",
  };
}

type Look = {
  issuerName?: string;
  logo?: { sourceUri?: { uri?: string } };
  heroImage?: { sourceUri?: { uri?: string } };
  homepageUri?: { uri?: string };
  dateTime?: { start?: string; doorsOpen?: string };
};

/** Pola wyglądu istniejącej klasy, które różnią się od aktualnych (null = nic do zmiany). */
export function classPatch(want: Look, have: unknown): Partial<Look> | null {
  const h = (have ?? {}) as Look;
  const patch: Partial<Look> = {};
  if (want.issuerName !== h.issuerName) patch.issuerName = want.issuerName;
  if (want.logo && want.logo.sourceUri?.uri !== h.logo?.sourceUri?.uri) patch.logo = want.logo;
  if (want.heroImage && want.heroImage.sourceUri?.uri !== h.heroImage?.sourceUri?.uri) patch.heroImage = want.heroImage;
  if (want.homepageUri && want.homepageUri.uri !== h.homepageUri?.uri) patch.homepageUri = want.homepageUri;
  if (want.dateTime && (want.dateTime.start !== h.dateTime?.start || want.dateTime.doorsOpen !== h.dateTime?.doorsOpen)) patch.dateTime = want.dateTime;
  return Object.keys(patch).length ? patch : null;
}

/** Klasa biletu (= koncert) w Google Wallet – tworzona, jeśli jej nie ma. Zwraca jej id. */
export async function ensureClass(ev: Ev): Promise<string> {
  const c = cfg();
  if (!c) throw new Error("GOOGLE_WALLET_NOT_CONFIGURED");
  const classId = `${c.issuer}.${safeId(ev.slug)}`;
  const cls = await api("GET", `eventTicketClass/${classId}`);
  if (cls.status === 404) {
    const r = await api("POST", "eventTicketClass", classBody(ev, classId));
    if (r.status >= 300 && r.status !== 409) throw new Error(`Google Wallet: klasa ${r.status} ${JSON.stringify(r.json).slice(0, 300)}`);
  } else if (cls.status >= 300) throw new Error(`Google Wallet: klasa ${cls.status} ${JSON.stringify(cls.json).slice(0, 300)}`);
  else {
    // klasa już jest – dociągamy zmiany wyglądu (nazwa organizatora, logo, adres strony, zdjęcie, godzina), bez ruszania reszty
    const patch = classPatch(classBody(ev, classId), cls.json);
    if (patch) {
      const r = await api("PATCH", `eventTicketClass/${classId}`, { ...patch, reviewStatus: "UNDER_REVIEW" });
      if (r.status >= 300) throw new Error(`Google Wallet: aktualizacja klasy ${r.status} ${JSON.stringify(r.json).slice(0, 300)}`);
    }
  }
  return classId;
}

/** Link „Zapisz w Portfelu Google” dla wszystkich ważnych biletów zamówienia. */
export async function googleWalletLink(o: OrderView): Promise<string> {
  const c = cfg();
  if (!c) throw new Error("GOOGLE_WALLET_NOT_CONFIGURED");
  const classId = await ensureClass(o.event);

  const end = new Date(new Date(o.event.starts_at).getTime() + 6 * 3600_000).toISOString();
  const bySeat = new Map(o.items.map((i) => [i.seat_id, i]));
  const ids: string[] = [];
  for (const t of o.tickets.filter((x) => x.status === "valid")) {
    const it = bySeat.get(t.seat_id);
    const id = `${c.issuer}.${safeId(`t-${t.code}`)}`;
    const ga = it ? isGa(it.seat.section) : true;
    const body = {
      id, classId, state: "ACTIVE",
      barcode: { type: "QR_CODE", value: t.code, alternateText: t.code.slice(0, 12).toUpperCase() },
      ticketHolderName: o.full_name,
      ticketNumber: t.code.slice(0, 12).toUpperCase(),
      ticketType: pl(it?.ticket_type === "reduced" ? "Ulgowy" : "Normalny"),
      ...(it && !ga ? { seatInfo: { section: pl(it.seat.section), row: pl(it.seat.row_label), seat: pl(String(it.seat.number)) } } : { seatInfo: { seat: pl("Nienumerowane – wolny wybór") } }),
      ...(it ? { faceValue: { micros: it.price_grosze * 10_000, currencyCode: "PLN" } } : {}),
      validTimeInterval: { end: { date: end } },
      textModulesData: [{ id: "wejscie", header: "Przed wejściem", body: o.event.entry_note || "Kod QR wpuszcza jedną osobę i działa raz." }],
      linksModuleData: { uris: [{ uri: `${env.siteUrl()}/zamowienie/${o.public_token}`, description: "Zamówienie i bilety PDF", id: "zamowienie" }] },
    };
    const r = await api("POST", "eventTicketObject", body);
    if (r.status === 409) await api("PUT", `eventTicketObject/${id}`, body); // już był – aktualizujemy (np. zmiana miejsca)
    else if (r.status >= 300) throw new Error(`Google Wallet: bilet ${r.status} ${JSON.stringify(r.json).slice(0, 300)}`);
    ids.push(id);
  }
  if (!ids.length) throw new Error("NO_VALID_TICKETS");
  const jwt = signJwt({ iss: c.email, aud: "google", typ: "savetowallet", origins: [env.siteUrl()], payload: { eventTicketObjects: ids.map((id) => ({ id })) } }, c.key);
  return `https://pay.google.com/gp/v/save/${jwt}`;
}

/** Sprawdza klucz konta serwisowego i dostęp do wydawcy (lista klas, 1 pozycja). */
export async function googleWalletPing(): Promise<{ ok: boolean; error?: string }> {
  const c = cfg();
  if (!c) return { ok: false, error: "brak GOOGLE_WALLET_ISSUER_ID / GOOGLE_WALLET_SA_KEY" };
  try {
    const r = await api("GET", `eventTicketClass?issuerId=${c.issuer}&maxResults=1`);
    return r.status < 300 ? { ok: true } : { ok: false, error: `HTTP ${r.status} ${JSON.stringify(r.json).slice(0, 300)}` };
  } catch (e) { return { ok: false, error: (e as Error).message.slice(0, 300) }; }
}
