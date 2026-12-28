import "server-only";
import { Resend } from "resend";
import { db } from "./db";
import { env } from "./env";
import { provider } from "./payments";
import { COLLECTOR_FEE_LINE } from "./collector";
import { dateLong, seatLabel, time, zl } from "./format";

/** Ważność rezerwacji zakładanej przez obsługę (godziny). */
export const RESERVATION_HOURS = 24;

export type Reservation = {
  id: string; ref: string; public_token: string; status: string; email: string; full_name: string; phone: string | null;
  total_grosze: number; collector_fee_grosze: number; collector_fee_unit_grosze: number; expires_at: string; created_at: string; paid_at: string | null; reservation_note: string | null;
  provider: string | null; provider_payment_id: string | null;
  delivery: "email" | "paczkomat" | "kurier"; shipping_grosze: number; ship_locker: string | null; ship_street: string | null; ship_postcode: string | null; ship_city: string | null;
  event: { slug: string; title: string; starts_at: string; venue: { name: string; hall: string; city: string; street: string | null } };
  items: { seat_id: number; category_name: string; price_grosze: number; seat: { section: string; row_label: string; number: number } }[];
};

const SELECT = "id,ref,public_token,status,email,full_name,phone,total_grosze,delivery,shipping_grosze,collector_fee_grosze,collector_fee_unit_grosze,ship_locker,ship_street,ship_postcode,ship_city,expires_at,created_at,paid_at,reservation_note,provider,provider_payment_id,event:events(slug,title,starts_at,venue:venues(name,hall,city,street)),items:order_items(seat_id,category_name,price_grosze,seat:seats(section,row_label,number))";

export async function reservationByToken(token: string): Promise<Reservation | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  await db().rpc("expire_stale_orders");
  const { data } = await db().from("orders").select(SELECT).eq("public_token", token).eq("reservation", true).maybeSingle();
  return data as unknown as Reservation | null;
}

export async function reservationById(id: string): Promise<Reservation | null> {
  const { data } = await db().from("orders").select(SELECT).eq("id", id).eq("reservation", true).maybeSingle();
  return data as unknown as Reservation | null;
}

export const reservationLink = (r: Pick<Reservation, "public_token">) => `${env.siteUrl()}/rezerwacja/${r.public_token}`;
export const isOpen = (r: Pick<Reservation, "status" | "expires_at">) => r.status === "pending" && new Date(r.expires_at).getTime() > Date.now();

/**
 * Tworzy nową płatność w bramce dla rezerwacji i zwraca adres strony płatności.
 * Poprzednia, niewykorzystana płatność jest zamykana, żeby klient nie zapłacił dwa razy.
 */
export async function startReservationPayment(token: string): Promise<{ url: string } | { error: string }> {
  const r = await reservationByToken(token);
  if (!r) return { error: "NOT_FOUND" };
  if (r.status === "paid") return { error: "ALREADY_PAID" };
  if (!isOpen(r)) return { error: "EXPIRED" };
  const p = provider();
  if (r.provider_payment_id) await provider(r.provider).cancel?.(r.provider_payment_id);
  const lines = new Map<string, { name: string; priceGrosze: number; quantity: number }>();
  for (const it of r.items) {
    const k = `${it.category_name}|${it.price_grosze}`;
    const l = lines.get(k) ?? { name: `${r.event.title} – ${it.category_name}`, priceGrosze: it.price_grosze, quantity: 0 };
    l.quantity++; lines.set(k, l);
  }
  if (r.collector_fee_grosze > 0) lines.set("fee", { name: COLLECTOR_FEE_LINE, priceGrosze: r.collector_fee_unit_grosze, quantity: r.collector_fee_grosze / r.collector_fee_unit_grosze });
  if (r.shipping_grosze > 0) lines.set("ship", { name: r.delivery === "paczkomat" ? "Dostawa biletów – Paczkomat InPost" : "Dostawa biletów – kurier", priceGrosze: r.shipping_grosze, quantity: 1 });
  const { paymentId, checkoutUrl } = await p.createCheckout({
    orderId: r.id, publicToken: r.public_token, email: r.email, totalGrosze: r.total_grosze, expiresAt: r.expires_at,
    description: `${r.event.title} – rezerwacja ${r.ref}`, lines: [...lines.values()],
  });
  await db().from("orders").update({ provider: p.name, provider_payment_id: paymentId }).eq("id", r.id);
  return { url: checkoutUrl };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const until = (d: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

/** Mail do klienta z linkiem do płatności (przy założeniu, ponownej wysyłce i przedłużeniu). */
export async function sendReservationEmail(r: Reservation, kind: "new" | "resend" | "extended" = "new"): Promise<void> {
  const key = env.resendKey();
  if (!key) throw new Error("EMAIL_NOT_CONFIGURED");
  const org = env.organizer();
  const ev = r.event;
  const link = reservationLink(r);
  const rows = r.items.map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">${esc(seatLabel(i.seat))}<br><span style="color:#55555c;font-size:13px">${esc(i.category_name)}</span></td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right;white-space:nowrap">${zl(i.price_grosze)}</td></tr>`).join("")
    + (r.collector_fee_grosze > 0 ? `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">${COLLECTOR_FEE_LINE} (${r.collector_fee_grosze / r.collector_fee_unit_grosze} × ${zl(r.collector_fee_unit_grosze)})</td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right">${zl(r.collector_fee_grosze)}</td></tr>` : "")
    + (r.shipping_grosze > 0 ? `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">Dostawa</td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right">${zl(r.shipping_grosze)}</td></tr>` : "");
  const lead = kind === "extended" ? "Przedłużyliśmy Twoją rezerwację." : "Zarezerwowaliśmy dla Ciebie bilety.";
  const html = `<!doctype html><html lang="pl"><body style="margin:0;background:#efeee9;font-family:Arial,Helvetica,sans-serif;color:#141416">
<div style="max-width:600px;margin:0 auto;padding:24px">
<div style="background:#fff;border-radius:14px;overflow:hidden">
<div style="background:#141416;color:#fff;padding:22px 28px;font-size:13px">${esc(org.name)} · rezerwacja ${r.ref}</div>
<div style="padding:28px">
<h1 style="margin:0 0 10px;font-size:26px;line-height:1.15">${esc(r.full_name.split(" ")[0])}, ${lead}</h1>
<p style="margin:0 0 18px;color:#3a3a40">Miejsca czekają na Ciebie do <b>${esc(until(r.expires_at))}</b>. Opłać je przez link poniżej (BLIK, karta, przelew). ${r.delivery === "email" ? "Po płatności od razu dostaniesz bilety PDF mailem." : `Po płatności wydrukujemy bilety kolekcjonerskie i wyślemy je ${r.delivery === "paczkomat" ? `do Paczkomatu ${esc(r.ship_locker ?? "")}` : `kurierem na adres: ${esc([r.ship_street, `${r.ship_postcode} ${r.ship_city}`].join(", "))}`}.`} Jeśli nie zapłacisz w tym czasie, rezerwacja wygaśnie, a miejsca wrócą do sprzedaży.</p>
<p style="margin:0 0 18px;font-size:16px"><b>${esc(ev.title)}</b><br>${esc(dateLong(ev.starts_at))}, ${time(ev.starts_at)}<br>${esc(ev.venue.name)}${ev.venue.hall ? `, ${esc(ev.venue.hall)}` : ""} · ${esc([ev.venue.street, ev.venue.city].filter(Boolean).join(", "))}</p>
<table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
<tr><td style="padding:12px 0;font-weight:bold">Do zapłaty</td><td style="padding:12px 0;text-align:right;font-weight:bold">${zl(r.total_grosze)}</td></tr></table>
<p style="margin:22px 0"><a href="${link}" style="display:inline-block;background:#ff5d52;color:#fff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:10px">Zapłać i odbierz bilety</a></p>
<p style="margin:0;color:#55555c;font-size:13px">Link: ${link}</p>
</div></div>
<p style="font-size:12px;color:#55555c;padding:14px 4px">Pytania: ${esc(org.supportEmail)} · ${esc(org.name)} · ${esc(org.details)}<br>Regulamin sprzedaży: ${env.siteUrl()}/regulamin</p>
</div></body></html>`;
  const { error } = await new Resend(key).emails.send({
    from: env.emailFrom(), to: r.email, replyTo: org.supportEmail,
    subject: `${kind === "extended" ? "Rezerwacja przedłużona" : "Rezerwacja biletów"}: ${ev.title} – zapłać do ${until(r.expires_at)}`,
    html,
  });
  if (error) throw new Error(error.message);
}
