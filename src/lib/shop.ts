import "server-only";
import { Resend } from "resend";
import { db } from "./db";
import { env } from "./env";
import { provider, type PaymentOutcome } from "./payments";
import { zl } from "./format";
import { issueShopDoc, docFilename, type IssuedDoc } from "./firmino";

export type Product = { id: string; slug: string; title: string; artist: string; description: string | null; price_grosze: number; vat_rate: number; stock: number | null; active: boolean; sort: number };
export type ShippingMethod = { code: "paczkomat" | "kurier"; name: string; price_grosze: number; active: boolean };
export type ShopOrder = {
  id: string; ref: string; public_token: string; status: string; email: string; full_name: string; phone: string | null;
  delivery: "paczkomat" | "kurier"; ship_name: string; ship_phone: string; ship_street: string | null; ship_postcode: string | null; ship_city: string | null; ship_locker: string | null;
  shipping_grosze: number; total_grosze: number; provider: string | null; provider_payment_id: string | null; expires_at: string; created_at: string;
  paid_at: string | null; emailed_at: string | null; shipped_at: string | null; tracking_no: string | null; admin_note: string | null; doc_status: string | null; doc_number: string | null;
  items: { title: string; qty: number; price_grosze: number }[];
};
const SELECT = "id,ref,public_token,status,email,full_name,phone,delivery,ship_name,ship_phone,ship_street,ship_postcode,ship_city,ship_locker,shipping_grosze,total_grosze,provider,provider_payment_id,expires_at,created_at,paid_at,emailed_at,shipped_at,tracking_no,admin_note,doc_status,doc_number,items:shop_order_items(title,qty,price_grosze)";

/**
 * Treści płyt na stronie (okładka, utwory, fragmenty 30 s). Ceny, stan magazynu, aktywność i cena zestawu są w bazie (panel → Sklep).
 */
export const DISCS: Record<string, { path: string; about: string; genre: string[]; awards?: string[]; cover: string; kicker: string; subtitle: string; blurb: string; badges?: [string, string][]; year?: string; navy?: boolean;
  /** wykonawca pokazywany na stronie (zamiast wpisanego w bazie), wydawca i dłuższy opis pod „O płycie” */
  artist?: string; publisher?: string; story?: ({ p: string } | { list: string[] })[]; tracks: { title: string; preview?: string }[]; /** cała płyta w serwisach streamingowych */ listen?: string }> = {
  "mix-flamenco": {
    path: "flamenko-bueno", genre: ["Flamenco"], artist: "Różni wykonawcy", publisher: "Wrocławskie Towarzystwo Gitarowe", year: "2012",
    about: "Flamenko Bueno: 12 nagrań flamenco i fuzji z jazzem na CD. Paco de Lucía, Tomatito, Cañizares, José Mercé i inni w wyborze Krzysztofa Pełecha.",
    story: [
      { p: "Flamenco bez granic. Paco de Lucía, Tomatito, Cañizares, Gerardo Núñez i José Mercé na jednej płycie, a obok nich artyści, którzy prowadzą flamenco w stronę jazzu i muzyki świata. To około godziny muzyki pełnej temperamentu, ognia i gitarowej wirtuozerii." },
      { p: "Wyboru dokonał Krzysztof Pełech, gitarzysta klasyczny i dyrektor artystyczny Wrocławskiego Festiwalu Gitarowego GITARA+. Sięgnął po nagrania gości festiwalu oraz muzyków, których chętnie widziałby na jego scenie." },
      { p: "Skąd „k” w tytule? To celowy żart: zamiast wiernej rekonstrukcji tradycji dostajesz flamenco nowoczesne, chętnie łączące się z innymi gatunkami." },
      { p: "Na płycie między innymi:" },
      { list: [
        "Paco de Lucía w tytułowym utworze z albumu „Solo Quiero Caminar”",
        "Tomatito i Michel Camilo, czyli gitara i fortepian w „La Fiesta” Chicka Corei",
        "Rafael Cortés i „El Ultimo Domingo”, gitarowa wersja tanga „To ostatnia niedziela” Jerzego Petersburskiego",
        "polskie akcenty: kompozycje zespołu Que Passa i Sławomira Dolaty (Danza del Fuego)",
      ] },
      { p: "Dobry wybór dla miłośników gitary i muzyki hiszpańskiej oraz dla tych, którzy dopiero odkrywają flamenco. Sprawdzi się też jako prezent." },
      { list: ["Wykonawcy: różni", "Wybór utworów: Krzysztof Pełech", "Wydawca: Wrocławskie Towarzystwo Gitarowe", "Rok wydania: 2012", "Nośnik: 1 płyta CD", "Gatunek: flamenco, jazz, muzyka świata"] },
    ],
    cover: "/covers/flamenko-bueno.jpg", kicker: "Składanka · 12 nagrań", subtitle: "Paco de Lucía, Tomatito, Cañizares i inni",
    blurb: "Od gitary Paco de Lucíi po fuzje z jazzem i muzyką świata. Wybór Krzysztofa Pełecha.",
    tracks: [
      { title: "Louis Winsberg – La Camarguaise (5:03)" },
      { title: "UHF – Positango (5:20)", preview: "/audio/mix-uhf-positango-30s.mp3" },
      { title: "Gerardo Núñez & Chano Domínguez – Para Chick (3:55)" },
      { title: "Rafael Cortés – El Ultimo Domingo (3:38)", preview: "/audio/mix-cortes-domingo-30s.mp3" },
      { title: "Paco de Lucía – Solo Quiero Caminar (6:20)", preview: "/audio/mix-paco-caminar-30s.mp3" },
      { title: "Tomatito & Michel Camilo – La Fiesta (6:02)", preview: "/audio/mix-camilo-fiesta-30s.mp3" },
      { title: "Que Passa – My Love Is for You (5:20)" },
      { title: "Carlos Piñana – Cairo (4:02)", preview: "/audio/mix-pinana-cairo-30s.mp3" },
      { title: "José Mercé – La vida sale (3:37)", preview: "/audio/mix-merce-vida-30s.mp3" },
      { title: "Danza del Fuego – Por qué no (5:11)", preview: "/audio/mix-danza-porque-30s.mp3" },
      { title: "Cañizares – Punto de Encuentro (4:11)" },
      { title: "Rão Kyao & Ketama – Vozes no Deserto (7:41)" },
    ],
  },
  "los-duendes-mezalians": {
    path: "los-duendes-mezalians", genre: ["Flamenco fusion", "World music"],
    awards: ["7. miejsce w folkowej liście albumów Adama Dobrzyńskiego", "1. miejsce na liście Radia Wnet (singiel „Fantasía”)"],
    about: "„Mezalians” (na okładce „Misalliance”) to debiutancki album wrocławskiego zespołu Los Duendes z 2023 roku: flamenco połączone z jazzem, muzyką latynoską i world music. Osiem utworów, w tym dwa instrumentalne. Śpiewa Borja Soto z Sewilli.",
    cover: "/covers/los-duendes-mezalians.jpg", kicker: "Album · 2023", subtitle: "Los Duendes · na okładce „Misalliance”", year: "2023", navy: true,
    blurb: "Wrocławski zespół, który założył śpiewak z Sewilli Borja Soto.",
    badges: [["7. miejsce", "folkowa lista Dobrzyńskiego"], ["1. miejsce", "„Fantasía”, lista Radia Wnet"]],
    tracks: [
      { title: "Misalliance" },
      { title: "Jugando a vivir" },
      { title: "Fantasía" },
      { title: "Llorona" },
      { title: "Abluvion" },
      { title: "Ederlezi", preview: "/audio/los-duendes-ederlezi-30s.mp3" },
      { title: "Soluna" },
      { title: "Esclavo de mi deseo" },
    ],
    listen: "https://bfan.link/misalliance",
  },
};

export type Bundle = { slugs: string[]; price_grosze: number; active: boolean };
export async function shopBundle(): Promise<Bundle | null> {
  const { data } = await db().from("shop_bundle").select("slugs,price_grosze,active").eq("id", 1).maybeSingle();
  return (data as Bundle | null) ?? null;
}

export async function shopProducts(all = false): Promise<Product[]> {
  let q = db().from("products").select("id,slug,title,artist,description,price_grosze,vat_rate,stock,active,sort").order("sort");
  if (!all) q = q.eq("active", true);
  const { data } = await q;
  return (data ?? []) as Product[];
}
export async function shippingMethods(all = false): Promise<ShippingMethod[]> {
  let q = db().from("shipping_methods").select("code,name,price_grosze,active").order("sort");
  if (!all) q = q.eq("active", true);
  const { data } = await q;
  return (data ?? []) as ShippingMethod[];
}

export async function shopOrderByToken(token: string): Promise<ShopOrder | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data } = await db().from("shop_orders").select(SELECT).eq("public_token", token).maybeSingle();
  return data as unknown as ShopOrder | null;
}
export async function shopOrderById(id: string): Promise<ShopOrder | null> {
  const { data } = await db().from("shop_orders").select(SELECT).eq("id", id).maybeSingle();
  return data as unknown as ShopOrder | null;
}

export async function startShopPayment(o: ShopOrder): Promise<string> {
  const p = provider();
  const lines = [
    ...o.items.map((i) => ({ name: `Płyta: ${i.title}`, priceGrosze: i.price_grosze, quantity: i.qty })),
    { name: o.delivery === "paczkomat" ? "Dostawa – Paczkomat InPost" : "Dostawa kurierska", priceGrosze: o.shipping_grosze, quantity: 1 },
  ];
  const { paymentId, checkoutUrl } = await p.createCheckout({
    orderId: o.id, publicToken: o.public_token, email: o.email, totalGrosze: o.total_grosze, expiresAt: o.expires_at,
    description: `Płyty Fandango Polska – zamówienie ${o.ref}`, lines, kind: "shop",
  });
  await db().from("shop_orders").update({ provider: p.name, provider_payment_id: paymentId }).eq("id", o.id);
  return checkoutUrl;
}

/** Stan płatności → zamówienie płyt. Po opłaceniu: paragon (Firmino) i mail z potwierdzeniem. Bezpieczne do wielokrotnego wywołania. */
export async function applyShopOutcome(orderId: string, outcome: PaymentOutcome): Promise<string> {
  if (outcome === "pending") return "pending";
  if (outcome !== "paid") {
    const { data, error } = await db().rpc("mark_shop_order_failed", { p_order_id: orderId, p_status: outcome === "expired" ? "expired" : "cancelled" });
    if (error) throw error;
    return data as string;
  }
  const { data, error } = await db().rpc("mark_shop_order_paid", { p_order_id: orderId });
  if (error) throw error;
  if (data === "paid") {
    const o = await shopOrderById(orderId);
    if (o) {
      let doc: IssuedDoc | null = null;
      try { doc = await issueShopDoc(orderId); } catch (e) { console.error("Firmino: paragon sklepu nie powstał", orderId, (e as Error).message); }
      try { await sendShopEmail(o, "paid", doc); await db().from("shop_orders").update({ emailed_at: new Date().toISOString() }).eq("id", orderId); }
      catch (e) { console.error("Mail sklepu nie wyszedł", orderId, e); }
      try { await notifyStaff(o); } catch (e) { console.error("Powiadomienie obsługi (sklep)", orderId, (e as Error).message); }
    }
  }
  return data as string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const shipTo = (o: Pick<ShopOrder, "delivery" | "ship_name" | "ship_phone" | "ship_street" | "ship_postcode" | "ship_city" | "ship_locker">) =>
  o.delivery === "paczkomat" ? `Paczkomat InPost ${o.ship_locker} · ${o.ship_name}, tel. ${o.ship_phone}` : `${o.ship_name}, ${o.ship_street}, ${o.ship_postcode} ${o.ship_city}, tel. ${o.ship_phone}`;

export async function sendShopEmail(o: ShopOrder, kind: "paid" | "shipped", doc?: IssuedDoc | null): Promise<void> {
  const key = env.resendKey();
  if (!key) { console.warn("RESEND_API_KEY nie ustawiony – mail sklepu pominięty", o.id); return; }
  const org = env.organizer();
  const rows = o.items.map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">${esc(i.title)} × ${i.qty}</td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right">${zl(i.qty * i.price_grosze)}</td></tr>`).join("")
    + `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">${o.delivery === "paczkomat" ? "Dostawa – Paczkomat InPost" : "Dostawa kurierska"}</td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right">${zl(o.shipping_grosze)}</td></tr>`;
  const track = o.tracking_no ? (o.delivery === "paczkomat" ? `https://inpost.pl/sledzenie-przesylek?number=${encodeURIComponent(o.tracking_no)}` : null) : null;
  const lead = kind === "paid"
    ? `Płatność przyjęta. Przygotujemy paczkę i wyślemy ją w ciągu 3 dni roboczych${doc ? `. Paragon${doc.number ? ` ${esc(doc.number)}` : ""} jest w załączniku` : ""}.`
    : `Twoja paczka jest w drodze${o.tracking_no ? ` – numer przesyłki: <b>${esc(o.tracking_no)}</b>${track ? ` (<a href="${track}">śledź przesyłkę</a>)` : ""}` : ""}.`;
  const html = `<!doctype html><html lang="pl"><body style="margin:0;background:#efeee9;font-family:Arial,Helvetica,sans-serif;color:#141416">
<div style="max-width:600px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:14px;overflow:hidden">
<div style="background:#141416;color:#fff;padding:22px 28px;font-size:13px">${esc(org.name)} · płyty · zamówienie ${o.ref}</div>
<div style="padding:28px">
<h1 style="margin:0 0 10px;font-size:26px;line-height:1.15">${kind === "paid" ? `Dziękujemy, ${esc(o.full_name.split(" ")[0])}!` : "Wysłaliśmy Twoje zamówienie"}</h1>
<p style="margin:0 0 18px;color:#3a3a40">${lead}</p>
<table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
<tr><td style="padding:12px 0;font-weight:bold">Razem</td><td style="padding:12px 0;text-align:right;font-weight:bold">${zl(o.total_grosze)}</td></tr></table>
<p style="margin:18px 0 0;font-size:14px;color:#3a3a40"><b>Dostawa:</b> ${esc(shipTo(o))}</p>
<p style="margin:18px 0 0;font-size:14px;color:#3a3a40">Status zamówienia: ${env.siteUrl()}/plyty/zamowienie/${o.public_token}</p>
</div></div>
<p style="font-size:12px;color:#55555c;padding:14px 4px">Pytania: ${esc(org.supportEmail)} · ${esc(org.name)} · ${esc(org.details)}<br>Regulamin: ${env.siteUrl()}/regulamin<br>Zwroty płyt: ${env.siteUrl()}/zwroty-plyt</p>
</div></body></html>`;
  const { error } = await new Resend(key).emails.send({
    from: env.emailFrom(), to: o.email,
    subject: kind === "paid" ? `Zamówienie płyt ${o.ref} – potwierdzenie` : `Zamówienie płyt ${o.ref} – wysłane`,
    html, attachments: doc ? [{ filename: docFilename(doc, o.id), content: doc.pdf }] : undefined,
  });
  if (error) throw new Error(error.message);
}

/** Krótki mail do obsługi o nowym zamówieniu do wysłania. */
async function notifyStaff(o: ShopOrder) {
  const key = env.resendKey();
  if (!key) return;
  const org = env.organizer();
  await new Resend(key).emails.send({
    from: env.emailFrom(), to: org.supportEmail,
    subject: `Do wysłania: płyty ${o.ref} (${zl(o.total_grosze)})`,
    html: `<p>Nowe opłacone zamówienie płyt <b>${o.ref}</b>:</p><ul>${o.items.map((i) => `<li>${esc(i.title)} × ${i.qty}</li>`).join("")}</ul><p>${esc(shipTo(o))}</p><p>Panel: ${env.siteUrl()}/admin/wysylki</p>`,
  });
}
