"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AdminSeatMap, { type PickedSeat } from "./AdminSeatMap";
import { api } from "./api";

type Item = { seat_id: number; label: string; category: string; price: number; ticket: string | null; usedNote: string | null; used: boolean };
type MapProps = Pick<Parameters<typeof AdminSeatMap>[0], "eventId" | "levels" | "seatRadius" | "categories">;
type Props = {
  order: { id: string; ref: string; status: string; email: string; total: number; group: boolean };
  items: Item[]; voided: number; isAdmin: boolean; emailReady: boolean; map: MapProps; ga?: boolean;
};

const zl = (g: number) => (g / 100).toLocaleString("pl-PL", { minimumFractionDigits: g % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " zł";

/** Miejsca i bilety zamówienia z edycją: zamiana miejsca, anulowanie wybranych biletów. */
export default function OrderItemsEditor({ order, items, voided, isAdmin, emailReady, map, ga }: Props) {
  const router = useRouter();
  const paid = order.status === "paid";
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [moving, setMoving] = useState<Item | null>(null);
  const [target, setTarget] = useState<PickedSeat | null>(null);
  const [reprice, setReprice] = useState(false);
  const [askCancel, setAskCancel] = useState(false);
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState<"cancelled" | "refunded">("cancelled");
  const [sendEmail, setSendEmail] = useState(emailReady);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);

  const picked = items.filter((i) => sel.has(i.seat_id));
  const refund = picked.reduce((t, i) => t + i.price, 0);
  const all = picked.length === items.length;
  const mailNote = (r: { emailed?: boolean; emailError?: string | null }) =>
    r.emailed ? ` Poprawione bilety wysłane na ${order.email}.` : r.emailError ? " E-mail nie wyszedł – wyślij bilety ponownie przyciskiem powyżej." : "";

  function toggle(id: number) {
    setSel((c) => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  async function doMove() {
    if (!moving || !target) return;
    setBusy(true); setMsg(null);
    const r = await api<{ old_price: number; new_price: number; total: number; emailed: boolean; emailError: string | null }>(
      `/api/admin/orders/${order.id}/items`, "POST", { action: "move", from: moving.seat_id, to: target.id, reprice, sendEmail });
    setBusy(false);
    if (!r.ok) { setMsg({ t: r.message }); return; }
    const diff = r.data.new_price - r.data.old_price;
    setMsg({ ok: true, t: `Bilet przeniesiony na: ${target.label}. Stary kod QR jest nieważny.${diff ? ` Różnica ceny: ${diff > 0 ? "dopłata" : "zwrot"} ${zl(Math.abs(diff))} – rozlicz z klientem.` : ""}${mailNote(r.data)}` });
    setMoving(null); setTarget(null); setReprice(false);
    router.refresh();
  }

  async function doCancel(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const r = await api<{ cancelled: number; refund: number; left: number; emailed: boolean; emailError: string | null }>(
      `/api/admin/orders/${order.id}/items`, "POST", { action: "cancel", seatIds: picked.map((i) => i.seat_id), status, reason, sendEmail });
    setBusy(false);
    if (!r.ok) { setMsg({ t: r.message }); return; }
    setMsg({ ok: true, t: `Anulowano ${r.data.cancelled} ${r.data.cancelled === 1 ? "bilet" : "bilety"}. ${r.data.refund ? `Do zwrotu klientowi: ${zl(r.data.refund)} – zwrot wykonaj w panelu Mollie.` : ""}${r.data.left === 0 ? " Zamówienie nie ma już biletów i zostało zamknięte." : ""}${mailNote(r.data)}` });
    setSel(new Set()); setAskCancel(false); setReason("");
    router.refresh();
  }

  const canCancel = paid && isAdmin;
  return (
    <>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr>
            {canCancel && <th style={{ width: 36 }}><span className="sr">Zaznacz</span></th>}
            <th>Miejsce</th><th>Kategoria</th><th>Bilet</th><th className="r">Cena</th>{paid && <th><span className="sr">Akcje</span></th>}
          </tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.seat_id} style={moving?.seat_id === i.seat_id ? { background: "color-mix(in srgb,var(--acc) 12%,transparent)" } : undefined}>
                {canCancel && <td><input type="checkbox" aria-label={`Zaznacz ${i.label}`} checked={sel.has(i.seat_id)} disabled={i.used || busy} onChange={() => toggle(i.seat_id)} /></td>}
                <td>{i.label}</td>
                <td>{i.category}</td>
                <td>{i.ticket ?? "—"}{i.usedNote && <span className="sub">{i.usedNote}</span>}</td>
                <td className="r">{zl(i.price)}</td>
                {paid && <td className="r">{!i.used && !ga && <button className="btn sm ghost" disabled={busy} onClick={() => { setMoving(i); setTarget(null); setMsg(null); }}>Zmień miejsce</button>}</td>}
              </tr>
            ))}
            <tr>
              <td colSpan={(canCancel ? 1 : 0) + 3}><b>Razem</b>{voided > 0 && <span className="sub">{voided} unieważnionych biletów (zamiany i anulowania)</span>}</td>
              <td className="r"><b>{zl(order.total)}</b></td>{paid && <td />}
            </tr>
          </tbody>
        </table>
      </div>

      {canCancel && picked.length > 0 && !askCancel && (
        <div className="toolbar">
          <span className="grow" style={{ fontSize: 14 }}><b>Zaznaczone: {picked.length}</b> · wartość {zl(refund)}</span>
          <button className="btn sm danger" disabled={busy} onClick={() => setAskCancel(true)}>Anuluj zaznaczone bilety…</button>
          <button className="btn sm ghost" onClick={() => setSel(new Set())}>Wyczyść</button>
        </div>
      )}
      {askCancel && (
        <form className="toolbar" onSubmit={doCancel}>
          <span style={{ fontSize: 14, width: "100%" }}>
            Anulować {picked.length} z {items.length} biletów ({picked.map((i) => i.label).join("; ")})? Kody QR przestaną działać, miejsca wrócą do sprzedaży.
            {refund > 0 && <> Kwota do zwrotu: <b>{zl(refund)}</b> – zwrot wykonasz w panelu Mollie.</>}
            {all && " To wszystkie bilety – zamówienie zostanie zamknięte."}
          </span>
          <label htmlFor="reason" style={{ margin: 0 }}>Powód</label>
          <input id="reason" className="grow" type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="np. klient nie może przyjść" style={{ minHeight: 40 }} />
          {all && <select aria-label="Status zamówienia" value={status} onChange={(e) => setStatus(e.target.value as "cancelled" | "refunded")} style={{ minHeight: 40 }}>
            <option value="cancelled">anulowane</option><option value="refunded">zwrócone</option>
          </select>}
          {!all && <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={sendEmail} disabled={!emailReady} onChange={(e) => setSendEmail(e.target.checked)} />wyślij klientowi pozostałe bilety{!emailReady && " (e-mail nieskonfigurowany)"}</label>}
          <button className="btn sm danger" disabled={busy}>Tak, anuluj</button>
          <button type="button" className="btn sm ghost" onClick={() => setAskCancel(false)}>Nie</button>
        </form>
      )}

      {moving && (
        <section className="card" style={{ marginTop: 16 }} aria-label="Zmiana miejsca">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>Zmiana miejsca: {moving.label}</h2>
            <button className="btn sm ghost" onClick={() => { setMoving(null); setTarget(null); }}>Zamknij</button>
          </div>
          {!target ? <p className="note">Kliknij na planie wolne miejsce, na które przenieść bilet ({moving.category}, {zl(moving.price)}).</p> : (
            <div className="toolbar">
              <span style={{ fontSize: 14, width: "100%" }}>
                Przenieść bilet z <b>{moving.label}</b> na <b>{target.label}</b> ({target.cat}, cennik {zl(target.price)})? Stary kod QR przestanie działać, klient dostanie nowy bilet.
                {order.group && " Przy przeliczeniu cena uwzględni rabat grupy."}
              </span>
              {isAdmin && <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={reprice} onChange={(e) => setReprice(e.target.checked)} />przelicz cenę według kategorii nowego miejsca</label>}
              {!isAdmin && <span className="note" style={{ margin: 0 }}>Cena zostaje bez zmian ({zl(moving.price)}).</span>}
              <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={sendEmail} disabled={!emailReady} onChange={(e) => setSendEmail(e.target.checked)} />wyślij klientowi nowe bilety{!emailReady && " (e-mail nieskonfigurowany)"}</label>
              <button className="btn sm" disabled={busy} onClick={doMove}>Tak, przenieś</button>
              <button className="btn sm ghost" onClick={() => setTarget(null)}>Wybierz inne</button>
            </div>
          )}
          <AdminSeatMap {...map} pick={{ orderRef: order.ref, onPick: setTarget }} />
        </section>
      )}
    </>
  );
}
