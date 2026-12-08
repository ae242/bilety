import Link from "next/link";
import { notFound } from "next/navigation";
import { currentAdmin } from "@/lib/admin/auth";
import { getOrder, ORDER_STATUS, paymentEvents, SOURCE } from "@/lib/admin/data";
import { seatLabel, zl } from "@/lib/format";
import { env } from "@/lib/env";
import OrderActions from "@/components/admin/OrderActions";

export const metadata = { title: "Zamówienie" };
const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" }) : "—");
const T: Record<string, string> = { valid: "ważny", used: "wykorzystany", void: "unieważniony" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o, me] = await Promise.all([getOrder(id), currentAdmin()]);
  if (!o) notFound();
  const pays = await paymentEvents(o.id);
  const ticketBySeat = new Map(o.tickets.filter((t) => t.status !== "void").map((t) => [t.seat_id, t]));
  const voided = o.tickets.filter((t) => t.status === "void").length;
  return (
    <>
      <div className="adm-head">
        <div>
          <p><Link href="/admin/zamowienia">← Zamówienia</Link></p>
          <h1>Zamówienie {o.ref}</h1>
          <p>{o.event.venue.city} · {o.event.title} · <span className={`badge b-${o.status}`}>{ORDER_STATUS[o.status]}</span> · {SOURCE[o.source]}</p>
        </div>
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
        </section>
        <section className="card">
          <h2>Działania</h2>
          <OrderActions order={{ id: o.id, status: o.status, email: o.email, full_name: o.full_name, phone: o.phone, admin_note: o.admin_note }} isAdmin={me?.role === "admin"} />
        </section>
      </div>
      <h2 style={{ marginTop: 24 }}>Miejsca i bilety</h2>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Miejsce</th><th>Kategoria</th><th>Bilet</th><th className="r">Cena</th></tr></thead>
          <tbody>
            {o.items.map((i) => {
              const t = ticketBySeat.get(i.seat_id);
              return <tr key={i.seat_id}><td>{seatLabel(i.seat)}</td><td>{i.category_name}</td><td>{t ? <>{T[t.status]}{t.used_at && <span className="sub">wejście {fmt(t.used_at)}{t.used_by ? ` · ${t.used_by}` : ""}</span>}</> : "—"}</td><td className="r">{zl(i.price_grosze)}</td></tr>;
            })}
            <tr><td colSpan={3}><b>Razem</b>{voided > 0 && <span className="sub">{voided} unieważnionych biletów</span>}</td><td className="r"><b>{zl(o.total_grosze)}</b></td></tr>
          </tbody>
        </table>
      </div>
      {pays.length > 0 && <>
        <h2 style={{ marginTop: 24 }}>Historia płatności</h2>
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Czas</th><th>Bramka</th><th>Id płatności</th><th>Stan</th></tr></thead>
          <tbody>{pays.map((p, i) => <tr key={i}><td>{fmt(p.received_at)}</td><td>{p.provider}</td><td>{p.external_id}</td><td>{(p.payload as { outcome?: string; status?: string } | null)?.outcome ?? (p.payload as { status?: string } | null)?.status ?? "—"}</td></tr>)}</tbody></table></div>
      </>}
    </>
  );
}
