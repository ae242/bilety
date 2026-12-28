import "server-only";
import { COLLECTOR_FEE_LINE } from "./collector";
import { db } from "./db";
import { env } from "./env";
import { isGa } from "./format";

/**
 * Firmino – wystawianie paragonów VAT i faktur do opłaconych zamówień.
 * API: https://www.firmino.pl/api/ (Basic Auth, limit 500 zapytań dziennie w wersji podstawowej).
 * Paragon = 3 zapytania (dodanie, rozliczenie, PDF); faktura dla nowego NIP-u – 4.
 */
const BASE = "https://app.firmino.pl/app/services/rest/api";

export class FirminoError extends Error {}

export const firminoConfigured = () => !!env.firmino();

async function call<T = unknown>(path: string, body?: unknown): Promise<T> {
  const c = env.firmino();
  if (!c) throw new FirminoError("Firmino nie jest skonfigurowane (FIRMINO_LOGIN, FIRMINO_PASSWORD)");
  const res = await fetch(`${BASE}/${path}`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${c.login}:${c.password}`).toString("base64")}`, "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  const text = await res.text();
  let j: { success?: boolean; response?: unknown } | null = null;
  try { j = JSON.parse(text); } catch { /* nie-JSON */ }
  if (!res.ok || !j || j.success === false) {
    const msg = typeof j?.response === "string" ? j.response : text.slice(0, 300);
    throw new FirminoError(`Firmino ${path.split("/").slice(0, 2).join("/")}: HTTP ${res.status} ${msg}`.trim());
  }
  return j.response as T;
}

async function downloadPdf(id: number): Promise<Buffer> {
  const c = env.firmino()!;
  const res = await fetch(`${BASE}/sale-documents/download/${id}`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${c.login}:${c.password}`).toString("base64")}` },
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  const buf = Buffer.from(await res.arrayBuffer());
  if (!res.ok || buf.subarray(0, 4).toString() !== "%PDF") throw new FirminoError(`Firmino PDF: HTTP ${res.status} ${buf.subarray(0, 200).toString()}`);
  return buf;
}

type Doc = { id?: number | string; number?: string; fullNumber?: string; documentNumber?: string; name?: string; ordinalNumber?: number };
const docNumber = (d: Doc) => d.fullNumber ?? d.documentNumber ?? d.number ?? d.name ?? (d.ordinalNumber != null ? String(d.ordinalNumber) : null);

/** Kontrahent „Klient detaliczny” do paragonów – z FIRMINO_RETAIL_CUSTOMER_ID albo tworzony raz i zapamiętany w bazie. */
async function retailCustomerId(): Promise<number> {
  const fromEnv = env.firmino()?.retailCustomerId;
  if (fromEnv) return Number(fromEnv);
  const { data } = await db().from("firmino_customers").select("firmino_id").eq("nip", "0000000000").maybeSingle();
  if (data) return Number(data.firmino_id);
  const c = await call<{ id: number }>("customers/add", { fullName: "Klient detaliczny", shortName: "KLIENT DETALICZNY", locality: "Wrocław", note: "Paragony ze sprzedaży biletów online (bilety.elfandango.pl)" });
  await db().from("firmino_customers").insert({ nip: "0000000000", firmino_id: c.id });
  return Number(c.id);
}

type Buyer = { id: string; buyer_nip: string | null; buyer_name: string; buyer_street: string | null; buyer_postcode: string | null; buyer_city: string; email: string };

/** Kontrahent do faktury: firma – z pamięci (NIP → id) albo nowy; osoba prywatna – zawsze nowy (bez NIP). */
async function customerForInvoice(o: Buyer): Promise<number> {
  const street = o.buyer_street ?? "";
  const m = street.match(/^(.*?)[\s,]+(\d+[a-zA-Z]?)(?:\s*\/\s*(\w+))?\s*$/); // „ul. Prosta 12/3” → ulica, dom, lokal
  const address = { locality: o.buyer_city.slice(0, 30), countryCode: "PL", street: (m ? m[1] : street).slice(0, 120) || undefined, houseNo: m?.[2], flatNo: m?.[3], postCode: o.buyer_postcode ?? undefined, email: o.email };
  if (!o.buyer_nip) {
    const c = await call<{ id: number }>("customers/add", { fullName: o.buyer_name.slice(0, 500), shortName: `OSOBA ${o.id.slice(0, 8).toUpperCase()}`, ...address, note: "Osoba prywatna – faktura do biletów (poza KSeF)" });
    return Number(c.id);
  }
  const { data } = await db().from("firmino_customers").select("firmino_id").eq("nip", o.buyer_nip).maybeSingle();
  if (data) return Number(data.firmino_id);
  const payload = { fullName: o.buyer_name.slice(0, 500), shortName: `NIP ${o.buyer_nip}`, tin: o.buyer_nip, ...address };
  let id: number;
  try {
    id = Number((await call<{ id: number }>("customers/add", payload)).id);
  } catch (e) {
    // kontrahent z tym NIP-em może już istnieć w Firmino (np. dodany ręcznie) – szukamy go
    const found = await call<{ content?: { id: number; tin?: string }[] } | { id: number; tin?: string }[]>("customers/find", { page: 1, size: 20, text: o.buyer_nip });
    const list = Array.isArray(found) ? found : found?.content ?? [];
    const hit = list.find((c) => (c.tin ?? "").replace(/\D/g, "") === o.buyer_nip);
    if (!hit) throw e;
    id = Number(hit.id);
  }
  await db().from("firmino_customers").upsert({ nip: o.buyer_nip, firmino_id: id });
  return id;
}

const day = (d: string | Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date(d));

export type IssuedDoc = { type: "par" | "fas"; number: string | null; pdf: Buffer };

/**
 * Wystawia (albo pobiera już wystawiony) paragon VAT / fakturę do opłaconego zamówienia.
 * Zwraca null, gdy Firmino nie jest skonfigurowane albo dokument nie dotyczy zamówienia. Błąd zapisuje w zamówieniu i rzuca dalej.
 */
export async function issueOrderDoc(orderId: string): Promise<IssuedDoc | null> {
  const cfg = env.firmino();
  if (!cfg) return null;
  const { data: claim, error: ce } = await db().rpc("claim_order_doc", { p_order_id: orderId });
  if (ce) throw ce;

  const { data: o, error } = await db().from("orders")
    .select("id,email,full_name,paid_at,delivery,shipping_grosze,collector_fee_grosze,collector_fee_unit_grosze,invoice_requested,buyer_nip,buyer_name,buyer_street,buyer_postcode,buyer_city,doc_type,doc_firmino_id,doc_number,event:events(title,starts_at,venue:venues(name,city)),items:order_items(category_name,price_grosze,ticket_type,seat:seats(section))")
    .eq("id", orderId).single();
  if (error || !o) throw error ?? new Error("ORDER_NOT_FOUND");

  if (claim === "done" && o.doc_firmino_id) return { type: o.doc_type as "par" | "fas", number: o.doc_number, pdf: await downloadPdf(Number(o.doc_firmino_id)) };
  if (claim !== "claimed") return null;

  try {
    const type = (o.doc_type ?? (o.invoice_requested ? "fas" : "par")) as "par" | "fas";
    let id = o.doc_firmino_id ? Number(o.doc_firmino_id) : null;
    let number: string | null = o.doc_number;
    if (!id) {
      const ev = o.event as unknown as { title: string; starts_at: string; venue: { name: string; city: string } };
      const when = new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "numeric", year: "numeric" }).format(new Date(ev.starts_at));
      const lines = new Map<string, { name: string; price: number; quantity: number }>();
      for (const it of o.items as unknown as { category_name: string; price_grosze: number; ticket_type: string; seat: { section: string } }[]) {
        const kind = it.ticket_type === "reduced" ? "ulgowy" : "normalny";
        const cat = isGa(it.seat.section) ? "" : `, ${it.category_name}`;
        const name = `Bilet ${kind}${cat} – ${ev.title}, ${when}, ${ev.venue.name}`.slice(0, 250);
        const k = `${name}|${it.price_grosze}`;
        const l = lines.get(k) ?? { name, price: it.price_grosze, quantity: 0 };
        l.quantity++; lines.set(k, l);
      }
      const customerId = type === "fas" ? await customerForInvoice(o as unknown as Buyer) : await retailCustomerId();
      const date = day(o.paid_at ?? new Date());
      const doc = await call<Doc>("sale-documents/add", {
        documentType: type,
        priceType: "gross",
        documentDate: date,
        saleDate: date,
        customer: { id: customerId },
        items: [
          ...[...lines.values()].map((l) => ({ name: l.name, unit: "szt", vatRate: cfg.vatRate, price: (l.price / 100).toFixed(2), quantity: String(l.quantity) })),
          ...(o.collector_fee_grosze > 0 ? [{ name: COLLECTOR_FEE_LINE, unit: "szt", vatRate: cfg.vatRate, price: (o.collector_fee_unit_grosze / 100).toFixed(2), quantity: String(o.collector_fee_grosze / o.collector_fee_unit_grosze) }] : []),
          // bilet kolekcjonerski: dostawa jako osobna pozycja ze stawką VAT biletu (świadczenie pomocnicze)
          ...(o.shipping_grosze > 0 ? [{ name: o.delivery === "paczkomat" ? "Dostawa biletów – Paczkomat InPost" : "Dostawa biletów – kurier", unit: "usł", vatRate: cfg.vatRate, price: (o.shipping_grosze / 100).toFixed(2), quantity: "1" }] : []),
        ],
        payment: { method: cfg.paymentMethod, termDate: date },
        printNotes: [`Zamówienie ${o.id.slice(0, 8).toUpperCase()}`, type === "par" ? [o.full_name, o.email].filter(Boolean).join(", ") : null, "bilety.elfandango.pl · zapłacono online"].filter(Boolean).join(" · ").slice(0, 500),
      });
      id = Number(doc.id);
      if (!id) throw new FirminoError(`Firmino nie zwróciło id dokumentu: ${JSON.stringify(doc).slice(0, 200)}`);
      number = docNumber(doc);
      // id zapisujemy od razu – ponowna próba nie wystawi drugiego dokumentu
      await db().from("orders").update({ doc_firmino_id: id, doc_number: number, doc_type: type }).eq("id", orderId);
      try { await call(`sale-documents/payoff/${id}`); } catch (e) { console.warn("Firmino: rozliczenie dokumentu", id, (e as Error).message); }
      if (!number) {
        try { number = docNumber(await call<Doc>(`sale-documents/get/${id}`)); } catch { /* numer nie jest konieczny */ }
      }
    }
    const pdf = await downloadPdf(id);
    await db().from("orders").update({ doc_status: "issued", doc_number: number, doc_error: null, doc_issued_at: new Date().toISOString() }).eq("id", orderId);
    return { type, number, pdf };
  } catch (e) {
    await db().from("orders").update({ doc_status: "error", doc_error: (e as Error).message.slice(0, 500) }).eq("id", orderId);
    throw e;
  }
}

/** Sprawdza logowanie do API Firmino jednym lekkim zapytaniem (lista kontrahentów, 1 pozycja). */
export async function firminoPing(): Promise<{ ok: boolean; error?: string }> {
  try { await call("customers/find", { page: 1, size: 1 }); return { ok: true }; }
  catch (e) { return { ok: false, error: (e as Error).message.slice(0, 300) }; }
}

export const docLabel = (t: "par" | "fas") => (t === "fas" ? "Faktura" : "Paragon");
export const docFilename = (d: IssuedDoc, orderId: string) => `${d.type === "fas" ? "faktura" : "paragon"}-${(d.number ?? orderId.slice(0, 8)).replace(/[^\w.-]+/g, "-")}.pdf`;

/** Paragon do opłaconego zamówienia ze sklepu (płyty + dostawa, VAT według pozycji). Zwraca null bez konfiguracji Firmino. */
export async function issueShopDoc(orderId: string): Promise<IssuedDoc | null> {
  const cfg = env.firmino();
  if (!cfg) return null;
  const { data: o, error } = await db().from("shop_orders")
    .select("id,ref,email,full_name,paid_at,delivery,shipping_grosze,doc_firmino_id,doc_number,items:shop_order_items(title,qty,price_grosze,vat_rate)")
    .eq("id", orderId).single();
  if (error || !o) throw error ?? new Error("ORDER_NOT_FOUND");
  if (o.doc_firmino_id) return { type: "par", number: o.doc_number, pdf: await downloadPdf(Number(o.doc_firmino_id)) };
  // ten sam paragon nie może powstać dwa razy: zajmujemy zamówienie znacznikiem „busy”
  const { data: claimed } = await db().from("shop_orders").update({ doc_status: "busy" }).eq("id", orderId).is("doc_firmino_id", null).or("doc_status.is.null,doc_status.eq.error").select("id");
  if (!claimed?.length) return null;
  try {
    const items = o.items as unknown as { title: string; qty: number; price_grosze: number; vat_rate: number }[];
    const main = Math.max(...items.map((i) => i.vat_rate)); // dostawa dzieli stawkę VAT towaru
    const date = day(o.paid_at ?? new Date());
    const doc = await call<Doc>("sale-documents/add", {
      documentType: "par", priceType: "gross", documentDate: date, saleDate: date,
      customer: { id: await retailCustomerId() },
      items: [
        ...items.map((i) => ({ name: `Płyta CD: ${i.title}`.slice(0, 250), unit: "szt", vatRate: String(i.vat_rate), price: (i.price_grosze / 100).toFixed(2), quantity: String(i.qty) })),
        ...(o.shipping_grosze > 0 ? [{ name: o.delivery === "paczkomat" ? "Dostawa – Paczkomat InPost" : "Dostawa kurierska", unit: "usł", vatRate: String(main), price: (o.shipping_grosze / 100).toFixed(2), quantity: "1" }] : []),
      ],
      payment: { method: cfg.paymentMethod, termDate: date },
      printNotes: `Zamówienie ${o.ref} · ${[o.full_name, o.email].join(", ")} · bilety.elfandango.pl/plyty · zapłacono online`.slice(0, 500),
    });
    const id = Number(doc.id);
    if (!id) throw new FirminoError(`Firmino nie zwróciło id dokumentu: ${JSON.stringify(doc).slice(0, 200)}`);
    let number = docNumber(doc);
    await db().from("shop_orders").update({ doc_firmino_id: id, doc_number: number, doc_type: "par" }).eq("id", orderId);
    try { await call(`sale-documents/payoff/${id}`); } catch (e) { console.warn("Firmino: rozliczenie dokumentu", id, (e as Error).message); }
    if (!number) { try { number = docNumber(await call<Doc>(`sale-documents/get/${id}`)); } catch { /* numer nie jest konieczny */ } }
    const pdf = await downloadPdf(id);
    await db().from("shop_orders").update({ doc_status: "issued", doc_number: number, doc_error: null, doc_issued_at: new Date().toISOString() }).eq("id", orderId);
    return { type: "par", number, pdf };
  } catch (e) {
    await db().from("shop_orders").update({ doc_status: "error", doc_error: (e as Error).message.slice(0, 500) }).eq("id", orderId);
    throw e;
  }
}
