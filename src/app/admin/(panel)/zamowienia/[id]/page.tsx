import Link from "next/link";
import { notFound } from "next/navigation";
import { currentAdmin } from "@/lib/admin/auth";
import { adminEvents, getOrder, ORDER_STATUS, orderHistory, paymentEvents, SOURCE } from "@/lib/admin/data";
import { emailConfigured } from "@/lib/email";
import OrderItemsEditor from "@/components/admin/OrderItemsEditor";
import DeleteButton from "@/components/admin/DeleteButton";
import { seatLabel, zl } from "@/lib/format";
import { env } from "@/lib/env";
import OrderActions from "@/components/admin/OrderActions";

import DocActions from "@/components/admin/DocActions";

export const metadata = { title: "Zamówienie" };
const DOC_STATUS: Record<string, string> = { none: "jeszcze nie wystawiony", pending: "wystawianie w toku", issued: "wystawiony", error: "błąd – spróbuj ponownie", skipped: "nie dotyczy (zamówienie grupowe / 0 zł)" };
const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" }) : "—");
const T: Record<string, string> = { valid: "ważny", used: "wykorzystany", void: "unieważniony" };
const kwota = (g: unknown) => (typeof g === "number" ? zl(g) : "—");
const n = (x: unknown) => (Array.isArray(x) ? x.length : 0);

/** Wpis dziennika po ludzku. */
function describe(action: string, d: Record<string, unknown> | null): string {
  const x = d ?? {};
  const r = (x.result ?? {}) as Record<string, unknown>;
  switch (action) {
    case "order_update": return "Poprawa danych klienta lub notatki";
    case "order_resend": return `Bilety wysłane ponownie na ${x.to ?? "adres klienta"}`;
    case "order_cancelled": return `Anulowanie całego zamówienia${x.reason ? ` – ${x.reason}` : ""}`;
    case "order_refunded": return `Oznaczenie jako zwrócone${x.reason ? ` – ${x.reason}` : ""}`;
    case "order_move_seat": return `Zamiana miejsca (bilet przeniesiony, nowy kod QR)${x.reprice ? `, cena ${kwota(x.old_price)} → ${kwota(x.new_price)}` : ""}`;
    case "order_cancel_items": return `Anulowanie ${n(x.seatIds)} ${n(x.seatIds) === 1 ? "biletu" : "biletów"}${x.via === "group" ? " (z karty grupy)" : ""}, do zwrotu ${kwota(x.refund ?? r.refund)}${x.reason ? ` – ${x.reason}` : ""}`;
    case "order_add_seats": return `Dodanie ${n(x.seatIds)} miejsc do grupy, nowe bilety`;
    case "order_document": return `${x.type === "fas" ? "Faktura" : "Paragon"} ${x.number ?? ""} wysłany klientowi`;
    case "order_reprice": return `Zmiana rabatu grupy na ${x.discount_pct}% – nowa suma ${kwota(x.total)}`;
    default: return action;
  }
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o, me] = await Promise.all([getOrder(id), currentAdmin()]);
  if (!o) notFound();
  const [pays, history, events] = await Promise.all([paymentEvents(o.id), orderHistory(o.id), adminEvents()]);
  const ev = events.find((e) => e.slug === o.event.slug)!;
  const ticketBySeat = new Map(o.tickets.filter((t) => t.status !== "void").map((t) => [t.seat_id, t]));
  const voided = o.tickets.filter((t) => t.status === "void").length;
  return (
    <>
      <div className="adm-head">
        <div>
          <p><Link href="/admin/zamowienia">← Zamówienia online</Link></p>
          <h1>Zamówienie {o.ref}</h1>
          <p>{o.event.venue.city} · {o.event.title} · <span className={`badge b-${o.status}`}>{ORDER_STATUS[o.status]}</span> · {o.reservation ? <Link href="/admin/rezerwacje">Rezerwacja 24 h</Link> : SOURCE[o.source]}{o.reservation_note ? ` · „${o.reservation_note}”` : ""}</p>
          {o.delivery && o.delivery !== "email" && <p className="msg" style={{ margin: "8px 0 0" }}><b>Bilet kolekcjonerski</b> · {o.delivery === "odbior" ? "odbiór osobisty" : o.delivery === "paczkomat" ? `Paczkomat ${o.ship_locker}` : `kurier: ${o.ship_street}, ${o.ship_postcode} ${o.ship_city}`} · {o.ship_name}, tel. {o.ship_phone} · dostawa {zl(o.shipping_grosze ?? 0)}{o.collector_fee_grosze ? ` · opłata kolekcjonerska ${zl(o.collector_fee_grosze)}` : ""} · {o.shipped_at ? `${o.delivery === "odbior" ? "wydane" : "wysłane"}${o.tracking_no ? ` (${o.tracking_no})` : ""}` : <Link href="/admin/wysylki">{o.delivery === "odbior" ? "do wydania" : "do nadania"}</Link>}{o.status === "paid" && <> · <a href={`/api/admin/orders/${o.id}/dl`} target="_blank" rel="noreferrer">drukuj bilety DL</a></>}</p>}
        </div>
        {me?.role === "admin" && ((o.status === "expired" && o.tickets.length === 0) || (o.status === "cancelled" && o.tickets.every((t) => t.status === "void" && !t.used_at))) && <DeleteButton url={`/api/admin/orders/${o.id}`} method="DELETE" what={`zamówienie ${o.ref}`} redirectTo="/admin/zamowienia" warning={o.status === "expired" ? "To porzucony koszyk – nie ma biletów ani płatności." : "Anulowane zamówienie zniknie z listy i rozliczeń razem z unieważnionymi biletami. Ślad zostanie w dzienniku zmian."} />}
      </div>
      <div className="grid2">
        <section className="card">
          <h2>Klient</h2>
          <dl className="kv">
            <dt>Imię i nazwisko</dt><dd>{o.full_name}</dd>
            <dt>E-mail</dt><dd><a href={`mailto:${o.email}`}>{o.email}</a></dd>
            <dt>Telefon</dt><dd>{o.phone ?? "—"}</dd>
            <dt>Zgoda marketingowa</dt><dd>{o.marketing_consent ? "tak" : "nie"}</dd>
            <dt>Utworzone</dt><dd>{fmt(o.created_at)}</dd>
            <dt>Opłacone</dt><dd>{fmt(o.paid_at)}</dd>
            <dt>Bilety wysłane</dt><dd>{fmt(o.emailed_at)}</dd>
            {o.cancelled_at && <><dt>Anulowane</dt><dd>{fmt(o.cancelled_at)}</dd></>}
            <dt>Płatność</dt><dd>{o.provider ?? "—"}{o.provider_payment_id ? ` · ${o.provider_payment_id}` : ""}</dd>
            {o.allocation_id && <><dt>Rezerwacja grupowa</dt><dd><Link href={`/admin/przydzial/${o.allocation_id}`}>otwórz</Link></dd></>}
            <dt>Link klienta</dt><dd><a href={`${env.siteUrl()}/zamowienie/${o.public_token}`} target="_blank" rel="noreferrer">strona zamówienia ↗</a></dd>
          </dl>
          {o.admin_note && <p className="msg" style={{ marginTop: 12 }}><b>Notatka:</b> {o.admin_note}</p>}
          <h2 style={{ marginTop: 18 }}>{o.invoice_requested ? "Faktura (Firmino)" : "Paragon (Firmino)"}</h2>
          <dl className="kv">
            {o.invoice_requested && <><dt>Nabywca</dt><dd>{o.buyer_name}<br />{o.buyer_nip ? `NIP ${o.buyer_nip}` : "osoba prywatna (bez NIP, poza KSeF)"}<br />{[o.buyer_street, [o.buyer_postcode, o.buyer_city].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</dd></>}
            <dt>Stan</dt><dd>{DOC_STATUS[o.doc_status] ?? o.doc_status}{o.doc_number ? ` · nr ${o.doc_number}` : ""}{o.doc_attempts > 1 ? ` · prób: ${o.doc_attempts}` : ""}</dd>
            {o.doc_issued_at && <><dt>Wystawiony</dt><dd>{fmt(o.doc_issued_at)}</dd></>}
            {o.doc_emailed_at && <><dt>Wysłany klientowi</dt><dd>{fmt(o.doc_emailed_at)}</dd></>}
            {o.doc_error && o.doc_status === "error" && <><dt>Błąd</dt><dd className="small">{o.doc_error}</dd></>}
          </dl>
          {o.status === "paid" && o.doc_status !== "skipped" && <DocActions id={o.id} issued={o.doc_status === "issued"} />}
          {o.invoice_requested && o.buyer_nip && o.doc_status === "issued" && <p className="small muted">Fakturę wyślij do KSeF w Firmino („Wyślij do KSeF” albo zbiorczo z bufora na koniec dnia).</p>}
        </section>
        <section className="card">
          <h2>Działania</h2>
          <OrderActions order={{ id: o.id, status: o.status, email: o.email, full_name: o.full_name, phone: o.phone, admin_note: o.admin_note }} isAdmin={me?.role === "admin"} />
        </section>
      </div>
      <h2 style={{ marginTop: 24 }}>Miejsca i bilety</h2>
      <OrderItemsEditor
        order={{ id: o.id, ref: o.ref, status: o.status, email: o.email, total: o.total_grosze, group: o.source === "group" }}
        items={o.items.map((i) => {
          const t = ticketBySeat.get(i.seat_id);
          return { seat_id: i.seat_id, label: seatLabel(i.seat, { admin: true }), category: i.category_name, price: i.price_grosze, ticket: t ? T[t.status] : null, used: t?.status === "used", usedNote: t?.used_at ? `wejście ${fmt(t.used_at)}${t.used_by ? ` · ${t.used_by}` : ""}` : null };
        })}
        voided={voided} isAdmin={me?.role === "admin"} ga={!!ev.venue.layout.generalAdmission} emailReady={emailConfigured()}
        map={{ eventId: ev.id, levels: ev.venue.layout.levels, seatRadius: ev.venue.layout.seatRadius, categories: ev.categories }}
      />
      {pays.length > 0 && <>
        <h2 style={{ marginTop: 24 }}>Historia płatności</h2>
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Czas</th><th>Bramka</th><th>Id płatności</th><th>Stan</th></tr></thead>
          <tbody>{pays.map((p, i) => <tr key={i}><td>{fmt(p.received_at)}</td><td>{p.provider}</td><td>{p.external_id}</td><td>{(p.payload as { outcome?: string; status?: string } | null)?.outcome ?? (p.payload as { status?: string } | null)?.status ?? "—"}</td></tr>)}</tbody></table></div>
      </>}
      {history.length > 0 && <>
        <h2 style={{ marginTop: 24 }}>Historia zmian</h2>
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Czas</th><th>Kto</th><th>Zmiana</th></tr></thead>
          <tbody>{history.map((h, i) => <tr key={i}><td>{fmt(h.at)}</td><td>{h.user_email ?? "—"}</td><td>{describe(h.action, h.details)}</td></tr>)}</tbody></table></div>
      </>}
    </>
  );
}
