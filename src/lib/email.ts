import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Resend } from "resend";
import type { OrderView } from "./data";
import { env } from "./env";
import { COLLECTOR_FEE_LINE } from "./collector";
import { dateLong, seatLabel, time, zl } from "./format";
import { ticketsPdf } from "./pdf";
import { googleWalletConfigured } from "./wallet/google";
import { MERGED } from "./domain";
import { docFilename, docLabel, type IssuedDoc } from "./firmino";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const emailConfigured = () => !!env.resendKey();

/** Regulamin w wersji obowiązującej przy zakupie – dołączany do maila z biletami (§ 6 ust. 8 regulaminu). */
let regulaminPdf: Buffer | null = null;
async function regulamin(): Promise<{ filename: string; content: Buffer } | null> {
  try { regulaminPdf ??= await readFile(join(process.cwd(), MERGED ? "src/assets/regulamin-elfandango.pdf" : "src/assets/regulamin.pdf")); }
  catch (e) { console.error("Brak pliku regulaminu PDF", (e as Error).message); return null; }
  return { filename: "Regulamin-sprzedazy-biletow-Fandango.pdf", content: regulaminPdf };
}

/** Wysyła bilety PDF. `to` pozwala obsłudze wysłać je na inny adres. */
export async function sendTicketsEmail(order: OrderView, to?: string, doc?: IssuedDoc | null): Promise<void> {
  const key = env.resendKey();
  if (!key) { console.warn("RESEND_API_KEY nie ustawiony – e-mail z biletami pominięty", order.id); return; }
  const ev = order.event;
  const link = `${env.siteUrl()}/zamowienie/${order.public_token}`;
  const org = env.organizer();
  const collector = !!order.delivery && order.delivery !== "email";
  if (collector) return sendCollectorEmail(order, to, doc);
  const rows = order.items.map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">${esc(seatLabel(i.seat))}<br><span style="color:#55555c;font-size:13px">${esc(i.category_name)}${i.ticket_type === "reduced" ? " · bilet ulgowy" : ""}</span></td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right;white-space:nowrap">${zl(i.price_grosze)}</td></tr>`).join("");
  const html = `<!doctype html><html lang="pl"><body style="margin:0;background:#efeee9;font-family:Arial,Helvetica,sans-serif;color:#141416">
<div style="max-width:600px;margin:0 auto;padding:24px">
<div style="background:#fff;border-radius:14px;overflow:hidden">
<div style="background:#141416;color:#fff;padding:22px 28px;font-size:13px">${esc(org.name)} · zamówienie ${order.id.slice(0, 8).toUpperCase()}</div>
<div style="padding:28px">
<h1 style="margin:0 0 10px;font-size:28px;line-height:1.1">Dziękujemy, ${esc(order.full_name.split(" ")[0])}! Twoje bilety są gotowe.</h1>
<p style="margin:0 0 18px;color:#3a3a40">${order.source === "group" ? "Twoja rezerwacja grupowa jest potwierdzona." : "Płatność została przyjęta."} Bilety PDF są w załączniku${doc ? `, razem z dokumentem zakupu (${doc.type === "fas" ? "faktura" : "paragon"}${doc.number ? ` ${esc(doc.number)}` : ""})` : ""} i regulaminem sprzedaży. Możesz je też pobrać w każdej chwili ze strony zamówienia.</p>
<p style="margin:0 0 18px;font-size:16px"><b>${esc(ev.title)}</b><br>${esc(dateLong(ev.starts_at))}, ${time(ev.starts_at)}<br>${esc(ev.venue.name)}, ${esc(ev.venue.hall)} · ${esc([ev.venue.street, ev.venue.city].filter(Boolean).join(", "))}</p>
<table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
<tr><td style="padding:12px 0;font-weight:bold">Razem</td><td style="padding:12px 0;text-align:right;font-weight:bold">${zl(order.total_grosze)}</td></tr></table>
<p style="margin:22px 0"><a href="${link}" style="display:inline-block;background:#ff5d52;color:#fff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:10px">Pobierz bilety (PDF)</a>${googleWalletConfigured() ? ` <a href="${env.siteUrl()}/api/wallet/google/${order.public_token}" style="display:inline-block;margin-top:8px;background:#141416;color:#fff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:10px">Dodaj do Portfela Google</a>` : ""}</p>
<p style="margin:0;color:#3a3a40;font-size:14px">Każdy bilet ma własny kod QR i wpuszcza jedną osobę. Jeśli idziesz z kimś, prześlij mu jego bilet. Kod działa jeden raz.</p>
</div></div>
<p style="font-size:12px;color:#55555c;padding:14px 4px">Pytania: ${esc(org.supportEmail)} · ${esc(org.name)} · ${esc(org.details)}<br>Regulamin sprzedaży: ${env.siteUrl()}/regulamin</p>
</div></body></html>`;
  const [pdf, reg] = await Promise.all([ticketsPdf(order), regulamin()]);
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: env.emailFrom(),
    to: to ?? order.email,
    subject: `Twoje bilety: ${ev.title}, ${new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "numeric", year: "numeric" }).format(new Date(ev.starts_at))}`,
    html,
    attachments: [
      { filename: `bilety-${order.id.slice(0, 8)}.pdf`, content: Buffer.from(pdf) },
      ...(doc ? [{ filename: docFilename(doc, order.id), content: doc.pdf }] : []),
      ...(reg ? [reg] : []),
    ],
  });
  if (error) throw new Error(error.message);
}

/** Osobny mail z paragonem/fakturą – gdy dokument powstał później niż bilety (np. po chwilowym błędzie Firmino). */
export async function sendDocEmail(order: OrderView, doc: IssuedDoc, to?: string): Promise<void> {
  const key = env.resendKey();
  if (!key) return;
  const org = env.organizer();
  const label = docLabel(doc.type);
  const ref = order.id.slice(0, 8).toUpperCase();
  const html = `<!doctype html><html lang="pl"><body style="margin:0;background:#efeee9;font-family:Arial,Helvetica,sans-serif;color:#141416">
<div style="max-width:600px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:14px;padding:28px">
<h1 style="margin:0 0 12px;font-size:24px">${label} do zamówienia ${ref}</h1>
<p style="margin:0 0 12px;color:#3a3a40">${esc(label)}${doc.number ? ` ${esc(doc.number)}` : ""} za bilety na <b>${esc(order.event.title)}</b> (${zl(order.total_grosze)}) jest w załączniku. Bilety wysłaliśmy wcześniej – są też na stronie zamówienia: ${env.siteUrl()}/zamowienie/${order.public_token}</p>
</div><p style="font-size:12px;color:#55555c;padding:14px 4px">Pytania: ${esc(org.supportEmail)} · ${esc(org.name)} · ${esc(org.details)}</p></div></body></html>`;
  const { error } = await new Resend(key).emails.send({
    from: env.emailFrom(), to: to ?? order.email,
    subject: `${label} do zamówienia ${ref} – ${order.event.title}`,
    html, attachments: [{ filename: docFilename(doc, order.id), content: doc.pdf }],
  });
  if (error) throw new Error(error.message);
}

/** Potwierdzenie zakupu biletów kolekcjonerskich: bez PDF z kodami (jedyny bilet to wydruk wysłany pocztą). */
async function sendCollectorEmail(order: OrderView, to?: string, doc?: IssuedDoc | null): Promise<void> {
  const key = env.resendKey();
  if (!key) return;
  const ev = order.event;
  const org = env.organizer();
  const pickup = order.delivery === "odbior";
  const dest = order.delivery === "paczkomat" ? `Paczkomat InPost ${order.ship_locker} (${order.ship_name}, tel. ${order.ship_phone})` : `${order.ship_name}, ${order.ship_street}, ${order.ship_postcode} ${order.ship_city}, tel. ${order.ship_phone}`;
  const rows = order.items.map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">${esc(seatLabel(i.seat))}<br><span style="color:#55555c;font-size:13px">${esc(i.category_name)}${i.ticket_type === "reduced" ? " · bilet ulgowy" : ""} · bilet kolekcjonerski</span></td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right;white-space:nowrap">${zl(i.price_grosze)}</td></tr>`).join("")
    + (order.collector_fee_grosze ? `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">${COLLECTOR_FEE_LINE}</td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right">${zl(order.collector_fee_grosze)}</td></tr>` : "")
    + (pickup ? "" : `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6">Dostawa – ${order.delivery === "paczkomat" ? "Paczkomat InPost" : "kurier"}</td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right">${zl(order.shipping_grosze ?? 0)}</td></tr>`);
  const html = `<!doctype html><html lang="pl"><body style="margin:0;background:#efeee9;font-family:Arial,Helvetica,sans-serif;color:#141416">
<div style="max-width:600px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:14px;overflow:hidden">
<div style="background:#141416;color:#fff;padding:22px 28px;font-size:13px">${esc(org.name)} · zamówienie ${order.id.slice(0, 8).toUpperCase()}</div>
<div style="padding:28px">
<h1 style="margin:0 0 10px;font-size:26px;line-height:1.15">Dziękujemy, ${esc(order.full_name.split(" ")[0])}! Bilety kolekcjonerskie są zamówione.</h1>
<p style="margin:0 0 18px;color:#3a3a40">${order.source === "group" ? "Twoja rezerwacja grupowa jest potwierdzona." : "Płatność została przyjęta."} ${pickup ? "Wydrukujemy bilety do odbioru osobistego – termin i miejsce ustalimy z Tobą." : `Wydrukujemy bilety i wyślemy je na: <b>${esc(dest)}</b>. Gdy paczka wyjdzie, dostaniesz maila z numerem przesyłki.`} Do wejścia na koncert służy kod QR na wydrukowanym bilecie.${doc ? ` W załączniku ${doc.type === "fas" ? "faktura" : "paragon"}${doc.number ? ` ${esc(doc.number)}` : ""}.` : ""}</p>
<p style="margin:0 0 18px;font-size:16px"><b>${esc(ev.title)}</b><br>${esc(dateLong(ev.starts_at))}, ${time(ev.starts_at)}<br>${esc(ev.venue.name)}, ${esc(ev.venue.hall)}</p>
<table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
<tr><td style="padding:12px 0;font-weight:bold">Razem</td><td style="padding:12px 0;text-align:right;font-weight:bold">${zl(order.total_grosze)}</td></tr></table>
<p style="margin:18px 0 0;font-size:14px;color:#3a3a40">Status zamówienia: ${env.siteUrl()}/zamowienie/${order.public_token}</p>
</div></div>
<p style="font-size:12px;color:#55555c;padding:14px 4px">Pytania: ${esc(org.supportEmail)} · ${esc(org.name)} · ${esc(org.details)}<br>Regulamin sprzedaży: ${env.siteUrl()}/regulamin</p>
</div></body></html>`;
  const reg = await regulamin();
  const { error } = await new Resend(key).emails.send({
    from: env.emailFrom(), to: to ?? order.email,
    subject: `Bilety kolekcjonerskie: ${ev.title} – zamówienie ${order.id.slice(0, 8).toUpperCase()}`,
    html, attachments: [...(doc ? [{ filename: docFilename(doc, order.id), content: doc.pdf }] : []), ...(reg ? [reg] : [])],
  });
  if (error) throw new Error(error.message);
}

/** Mail „wysłaliśmy bilety” z numerem przesyłki. */
export async function sendTicketsShippedEmail(order: OrderView): Promise<void> {
  const key = env.resendKey();
  if (!key) return;
  const org = env.organizer();
  const ref = order.id.slice(0, 8).toUpperCase();
  const track = order.tracking_no && order.delivery === "paczkomat" ? `https://inpost.pl/sledzenie-przesylek?number=${encodeURIComponent(order.tracking_no)}` : null;
  const html = `<!doctype html><html lang="pl"><body style="margin:0;background:#efeee9;font-family:Arial,Helvetica,sans-serif;color:#141416">
<div style="max-width:600px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:14px;padding:28px">
<h1 style="margin:0 0 12px;font-size:24px">Wysłaliśmy Twoje bilety kolekcjonerskie</h1>
<p style="margin:0 0 12px;color:#3a3a40">Bilety na <b>${esc(order.event.title)}</b> (zamówienie ${ref}) są w drodze${order.tracking_no ? ` – numer przesyłki: <b>${esc(order.tracking_no)}</b>${track ? ` (<a href="${track}">śledź przesyłkę</a>)` : ""}` : ""}. Zabierz je na koncert – wejście na podstawie kodu QR z biletu.</p>
</div><p style="font-size:12px;color:#55555c;padding:14px 4px">Pytania: ${esc(org.supportEmail)} · ${esc(org.name)}</p></div></body></html>`;
  const { error } = await new Resend(key).emails.send({ from: env.emailFrom(), to: order.email, subject: `Bilety wysłane – ${order.event.title} (${ref})`, html });
  if (error) throw new Error(error.message);
}
