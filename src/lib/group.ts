import "server-only";
import { Resend } from "resend";
import { db } from "./db";
import { env } from "./env";
import { COLLECTOR_FEE_GROSZE, COLLECTOR_FEE_LINE } from "./collector";
import { formatAccount } from "./bank";
import { dateLong, seatLabel, time, zl } from "./format";
import { shippingMethods } from "./shop";
import type { AllocationRow, AllocSeat } from "./admin/data";

export const BANK_KEY = "bank_account";

export async function bankAccount(): Promise<string | null> {
  const { data } = await db().from("app_settings").select("value").eq("key", BANK_KEY).maybeSingle();
  return (data?.value as string | undefined) ?? null;
}

/** Kwota do zapłaty przez grupę – tak samo liczy ją baza przy wystawianiu biletów. */
export async function groupAmount(a: Pick<AllocationRow, "discount_pct" | "delivery">, seats: AllocSeat[]) {
  const tickets = seats.reduce((t, s) => t + Math.round((s.cat.price_grosze * (100 - Number(a.discount_pct))) / 100), 0);
  const collector = a.delivery !== "email";
  const fee = collector && Number(a.discount_pct) < 100 ? COLLECTOR_FEE_GROSZE * seats.length : 0; // zaproszenia bez opłaty
  const shipping = collector ? (await shippingMethods()).find((m) => m.code === a.delivery)?.price_grosze ?? 0 : 0;
  return { tickets, fee, shipping, total: tickets + fee + shipping };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const until = (d: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

type Ev = { title: string; starts_at: string; venue: { name: string; hall: string; city: string } };

/** Potwierdzenie rezerwacji grupowej (przed płatnością): miejsca, kwota, sposób zapłaty. Bez biletów. */
export async function sendGroupReservationEmail(a: AllocationRow, ev: Ev, seats: AllocSeat[]): Promise<void> {
  const key = env.resendKey();
  if (!key) throw new Error("EMAIL_NOT_CONFIGURED");
  if (!a.contact_email || !a.contact_name) throw new Error("CONTACT_REQUIRED");
  if (!seats.length) throw new Error("NO_SEATS");
  const org = env.organizer();
  const sum = await groupAmount(a, seats);
  const ref = `G-${a.id.slice(0, 8).toUpperCase()}`;
  const method = a.payment_method;
  const byTransfer = sum.total > 0 && (method === "przelew" || method === "faktura VAT");
  const account = byTransfer ? await bankAccount() : null;
  if (byTransfer && !account) throw new Error("BANK_ACCOUNT_MISSING");
  const row = (label: string, value: string, bold = false) => `<tr><td style="padding:8px 0;border-bottom:1px solid #ecebe6${bold ? ";font-weight:bold" : ""}">${label}</td><td style="padding:8px 0;border-bottom:1px solid #ecebe6;text-align:right;white-space:nowrap${bold ? ";font-weight:bold" : ""}">${value}</td></tr>`;
  const pay = sum.total === 0 ? "<p style=\"margin:18px 0 0\">Rezerwacja jest bezpłatna.</p>"
    : byTransfer ? `<p style="margin:18px 0 6px"><b>Zapłać przelewem</b></p>
<p style="margin:0;line-height:1.6">Odbiorca: ${esc(org.name)}<br>Numer konta: <b>${esc(formatAccount(account!))}</b><br>Kwota: <b>${zl(sum.total)}</b><br>Tytuł przelewu: <b>${esc(`${ref} ${a.name}`)}</b></p>`
    : method === "gotówka" ? `<p style="margin:18px 0 0"><b>Płatność gotówką:</b> ${zl(sum.total)}. Termin i miejsce przekazania gotówki ustalimy z Tobą.</p>`
    : `<p style="margin:18px 0 0">Kwota do zapłaty: <b>${zl(sum.total)}</b>. Sposób płatności ustalimy z Tobą.</p>`;
  const tickets = a.delivery === "email"
    ? "Po potwierdzeniu płatności wyślemy bilety elektroniczne (PDF) na ten adres e-mail."
    : a.delivery === "odbior" ? "Po potwierdzeniu płatności wydrukujemy bilety kolekcjonerskie do odbioru osobistego – termin i miejsce ustalimy z Tobą."
    : `Po potwierdzeniu płatności wydrukujemy bilety kolekcjonerskie i wyślemy je ${a.delivery === "paczkomat" ? `do Paczkomatu ${esc(a.ship_locker ?? "")}` : `kurierem na adres: ${esc(`${a.ship_street ?? ""}, ${a.ship_postcode ?? ""} ${a.ship_city ?? ""}`)}`}.`;
  const list = seats.length > 40 ? `${seats.length} miejsc` : seats.map((s) => esc(seatLabel(s.seat))).join("<br>");
  const html = `<!doctype html><html lang="pl"><body style="margin:0;background:#efeee9;font-family:Arial,Helvetica,sans-serif;color:#141416">
<div style="max-width:600px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:14px;overflow:hidden">
<div style="background:#141416;color:#fff;padding:22px 28px;font-size:13px">${esc(org.name)} · rezerwacja grupowa ${ref}</div>
<div style="padding:28px">
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.2">Potwierdzamy rezerwację grupową</h1>
<p style="margin:0 0 14px;color:#3a3a40">${esc(a.name)} · ${esc(a.contact_name)}. ${a.option_until ? `Miejsca trzymamy do <b>${esc(until(a.option_until))}</b>.` : ""} <b>Bilety stają się aktywne dopiero po potwierdzeniu płatności.</b> ${tickets}</p>
<p style="margin:0 0 14px;font-size:16px"><b>${esc(ev.title)}</b><br>${esc(dateLong(ev.starts_at))}, ${time(ev.starts_at)}<br>${esc(ev.venue.name)}${ev.venue.hall ? `, ${esc(ev.venue.hall)}` : ""} · ${esc(ev.venue.city)}</p>
<p style="margin:0 0 14px;font-size:13px;color:#55555c">${list}</p>
<table style="width:100%;border-collapse:collapse;font-size:15px">
${row(`Bilety (${seats.length})${Number(a.discount_pct) > 0 ? ` – rabat ${Number(a.discount_pct)}%` : ""}`, zl(sum.tickets))}
${sum.fee ? row(`${COLLECTOR_FEE_LINE} (${seats.length} × ${zl(COLLECTOR_FEE_GROSZE)})`, zl(sum.fee)) : ""}
${sum.shipping ? row("Dostawa", zl(sum.shipping)) : ""}
${row("Razem", zl(sum.total), true)}
</table>${pay}
</div></div>
<p style="font-size:12px;color:#55555c;padding:14px 4px">Pytania: ${esc(org.supportEmail)} · ${esc(org.name)} · ${esc(org.details)}<br>Regulamin sprzedaży: ${env.siteUrl()}/regulamin</p>
</div></body></html>`;
  const { error } = await new Resend(key).emails.send({ from: env.emailFrom(), to: a.contact_email, replyTo: org.supportEmail, subject: `Rezerwacja grupowa ${ref}: ${ev.title}`, html });
  if (error) throw new Error(error.message);
}
