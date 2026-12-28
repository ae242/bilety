import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { zl } from "@/lib/format";
import ShipActions from "@/components/admin/ShipActions";

export const metadata = { title: "Wysyłki" };
export const dynamic = "force-dynamic";

type Row = {
  kind: "tickets" | "shop"; id: string; ref: string; paid_at: string; full_name: string; email: string; total_grosze: number;
  delivery: string; ship_name: string | null; ship_phone: string | null; ship_street: string | null; ship_postcode: string | null; ship_city: string | null; ship_locker: string | null;
  shipped_at: string | null; tracking_no: string | null; printed_at?: string | null; what: string;
};
const when = (d: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

export default async function ShippingPage({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  await requireAdminPage();
  const all = (await searchParams).all === "1";
  const SHIP = "delivery,ship_name,ship_phone,ship_street,ship_postcode,ship_city,ship_locker,shipped_at,tracking_no";
  let tq = db().from("orders").select(`id,ref,paid_at,full_name,email,total_grosze,printed_at,${SHIP},event:events(title),items:order_items(seat_id)`).eq("status", "paid").neq("delivery", "email").order("paid_at");
  let sq = db().from("shop_orders").select(`id,ref,paid_at,full_name,email,total_grosze,${SHIP},items:shop_order_items(title,qty)`).eq("status", "paid").order("paid_at");
  if (!all) { tq = tq.is("shipped_at", null); sq = sq.is("shipped_at", null); }
  const [{ data: t }, { data: s }] = await Promise.all([tq, sq]);
  const rows: Row[] = [
    ...(t ?? []).map((o) => ({ ...(o as unknown as Row), kind: "tickets" as const, what: `${(o.items as unknown[]).length} × bilet kolekcjonerski · ${(o.event as unknown as { title: string }).title}` })),
    ...(s ?? []).map((o) => ({ ...(o as unknown as Row), kind: "shop" as const, what: (o.items as { title: string; qty: number }[]).map((i) => `${i.qty} × ${i.title}`).join(", ") })),
  ].sort((a, b) => a.paid_at.localeCompare(b.paid_at));
  return (
    <>
      <div className="adm-head">
        <div><h1>Wysyłki</h1><p>Opłacone zamówienia z dostawą: bilety kolekcjonerskie (także do odbioru osobistego) i płyty. {all ? "Wszystkie, także wysłane." : "Do nadania."}</p></div>
        <div className="row"><Link className="btn sm ghost" href={all ? "/admin/wysylki" : "/admin/wysylki?all=1"}>{all ? "Tylko do nadania" : "Pokaż też wysłane"}</Link><Link className="btn sm ghost" href="/admin/sklep">Sklep i koszty dostawy</Link></div>
      </div>
      {!rows.length ? <p className="empty card">Nic nie czeka na wysyłkę.</p> : (
        <div className="card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="tbl">
            <thead><tr><th>Zamówienie</th><th>Co</th><th>Dostawa</th><th className="r">Kwota</th><th>Akcje</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.kind + r.id}>
                <td><b>{r.kind === "tickets" ? <Link href={`/admin/zamowienia/${r.id}`}>{r.ref}</Link> : r.ref}</b><br /><span className="note">{when(r.paid_at)}<br />{r.full_name} · {r.email}</span></td>
                <td style={{ maxWidth: 260 }}>{r.what}{r.kind === "tickets" && r.printed_at && <><br /><span className="note">wydrukowano {when(r.printed_at)}</span></>}</td>
                <td style={{ maxWidth: 260 }}>{r.delivery === "odbior" ? <><b>Odbiór osobisty</b><br /></> : r.delivery === "paczkomat" ? <><b>Paczkomat {r.ship_locker}</b><br /></> : <><b>Kurier</b><br />{r.ship_street}, {r.ship_postcode} {r.ship_city}<br /></>}<span className="note">{r.ship_name} · tel. {r.ship_phone}</span></td>
                <td className="r">{zl(r.total_grosze)}</td>
                <td><ShipActions kind={r.kind} id={r.id} shipped={!!r.shipped_at} tracking={r.tracking_no} pickup={r.delivery === "odbior"} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <p className="note" style={{ marginTop: 12 }}>Bilety DL drukuj w skali 100% („Rzeczywisty rozmiar”), papier 210 × 99 mm. „Na blankiet” drukuje tylko kod QR i miejsce na sali, w prawym polu o szerokości 62 mm – do gotowych blankietów z własnym projektem. Paczki nadajesz w Managerze Paczek InPost; numer przesyłki wpisz przed kliknięciem „Wysłane” – trafi do maila klienta.</p>
    </>
  );
}
