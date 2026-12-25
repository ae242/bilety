import { shippingMethods } from "@/lib/shop";
import Link from "next/link";
import { db } from "@/lib/db";
import { adminEvents, eventStats } from "@/lib/admin/data";
import { RESERVATION_HOURS, reservationLink } from "@/lib/reservations";
import { zl } from "@/lib/format";
import ReservationForm from "@/components/admin/ReservationForm";
import ReservationActions from "@/components/admin/ReservationActions";

export const metadata = { title: "Rezerwacje 24 h" };
export const dynamic = "force-dynamic";

type Row = { id: string; ref: string; public_token: string; status: string; full_name: string; email: string; phone: string | null; total_grosze: number; expires_at: string; created_at: string; paid_at: string | null; reservation_note: string | null; event: { title: string; venue: { city: string } }; items: { count: number }[] };
const fmt = (d: string) => new Date(d).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
function left(exp: string) {
  const m = Math.max(0, Math.round((new Date(exp).getTime() - Date.now()) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}

export default async function ReservationsPage() {
  await db().rpc("expire_stale_orders");
  const now = Date.now();
  const [events, { data }] = await Promise.all([
    adminEvents(),
    db().from("orders").select("id,ref,public_token,status,full_name,email,phone,total_grosze,expires_at,created_at,paid_at,reservation_note,event:events(title,venue:venues(city)),items:order_items(count)")
      .eq("reservation", true).order("created_at", { ascending: false }).limit(200),
  ]);
  const open = events.filter((e) => e.sales_open && (!e.sales_from || new Date(e.sales_from).getTime() <= now) && (!e.sales_end || new Date(e.sales_end).getTime() > now));
  const stats = await Promise.all(open.map((e) => eventStats(e.id)));
  const formEvents = open.map((e, i) => ({
    id: e.id, title: e.title, ga: !!e.venue.layout.generalAdmission, collector: e.collector_enabled, free: stats[i].available,
    when: new Date(e.starts_at).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" }),
    price: Math.max(0, ...e.categories.map((c) => c.price_grosze)),
    levels: e.venue.layout.levels, seatRadius: e.venue.layout.seatRadius, categories: e.categories,
  }));
  const rows = (data ?? []) as unknown as Row[];
  const status = (r: Row) => r.status === "paid" ? ["Opłacona", "b-paid"] : r.status === "pending" && new Date(r.expires_at).getTime() > now ? [`Czeka · zostało ${left(r.expires_at)}`, "b-pending"] : r.status === "cancelled" ? ["Anulowana", "b-cancelled"] : ["Wygasła", "b-expired"];
  const waiting = rows.filter((r) => r.status === "pending" && new Date(r.expires_at).getTime() > now);

  return (
    <>
      <div className="adm-head"><div><h1>Rezerwacje 24 h</h1><p>Gdy ktoś prosi mailem o rezerwację: załóż ją tutaj, a klient dostanie link do płatności ważny {RESERVATION_HOURS} h.</p></div></div>
      <ReservationForm events={formEvents} hours={RESERVATION_HOURS} shipping={(await shippingMethods()).map((x) => ({ code: x.code, name: x.name, price_grosze: x.price_grosze }))} />

      <h2 style={{ marginTop: 28 }}>Rezerwacje {waiting.length > 0 && <span className="badge b-pending">{waiting.length} czeka na płatność</span>}</h2>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Nr</th><th>Klient</th><th>Koncert</th><th className="r">Bilety</th><th className="r">Kwota</th><th>Status</th><th className="r">Akcje</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const [label, cls] = status(r);
              const isOpen = r.status === "pending" && new Date(r.expires_at).getTime() > now;
              return (
                <tr key={r.id}>
                  <td><Link href={`/admin/zamowienia/${r.id}`}>{r.ref}</Link><span className="sub">{fmt(r.created_at)}</span></td>
                  <td>{r.full_name}<span className="sub">{r.email}{r.phone ? ` · ${r.phone}` : ""}</span>{r.reservation_note && <span className="sub">„{r.reservation_note}”</span>}</td>
                  <td>{r.event.title}<span className="sub">{r.event.venue.city}</span></td>
                  <td className="r">{r.items[0]?.count ?? 0}</td>
                  <td className="r">{zl(r.total_grosze)}</td>
                  <td><span className={`badge ${cls}`}>{label}</span>{isOpen && <span className="sub">do {fmt(r.expires_at)}</span>}{r.paid_at && <span className="sub">{fmt(r.paid_at)}</span>}</td>
                  <td className="r"><ReservationActions id={r.id} link={reservationLink(r)} open={isOpen} /></td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={7} className="empty">Nie ma jeszcze rezerwacji.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="note">Opłacone rezerwacje są też na liście „Zamówienia online” razem z biletami.</p>
    </>
  );
}
