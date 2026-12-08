"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

type O = { id: string; status: string; email: string; full_name: string; phone: string | null; admin_note: string | null };

export default function OrderActions({ order, isAdmin }: { order: O; isAdmin: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(false);
  const [ask, setAsk] = useState<null | "to" | "cancel" | "refund">(null);
  const [text, setText] = useState("");
  const paid = order.status === "paid";

  async function run(fn: () => Promise<{ ok: boolean; message?: string }>, done: string) {
    setBusy(true); setMsg(null);
    const r = await fn();
    setBusy(false);
    setMsg(r.ok ? { t: done, ok: true } : { t: (r as { message: string }).message });
    if (r.ok) router.refresh();
  }

  return (
    <div>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      <div className="row">
        {paid && <a className="btn sm dark" href={`/api/admin/orders/${order.id}/pdf`}>Pobierz bilety PDF</a>}
        {paid && <button className="btn sm" disabled={busy} onClick={() => run(() => api(`/api/admin/orders/${order.id}/resend`, "POST", {}), `Bilety wysłane na ${order.email}.`)}>Wyślij bilety ponownie</button>}
        {paid && <button className="btn sm ghost" disabled={busy} onClick={() => { setAsk("to"); setText(""); }}>Wyślij na inny adres</button>}
        <button className="btn sm ghost" onClick={() => setEdit((v) => !v)}>{edit ? "Zamknij edycję" : "Popraw dane / notatka"}</button>
      </div>

      {ask && (
        <form className="toolbar" onSubmit={(e) => {
          e.preventDefault();
          const a = ask; setAsk(null);
          if (a === "to") run(() => api(`/api/admin/orders/${order.id}/resend`, "POST", { to: text }), `Bilety wysłane na ${text}.`);
          if (a === "cancel") run(() => api(`/api/admin/orders/${order.id}/cancel`, "POST", { status: "cancelled", reason: text }), "Zamówienie anulowane, miejsca wróciły do sprzedaży.");
          if (a === "refund") run(() => api(`/api/admin/orders/${order.id}/cancel`, "POST", { status: "refunded", reason: text }), "Oznaczono jako zwrócone.");
        }}>
          <label htmlFor="ask" style={{ margin: 0, width: "100%" }}>{ask === "to" ? "Adres e-mail, na który wysłać bilety:" : ask === "cancel" ? "Powód anulowania (bilety zostaną unieważnione):" : "Powód zwrotu (bilety zostaną unieważnione):"}</label>
          <input id="ask" className="grow" type={ask === "to" ? "email" : "text"} required={ask === "to"} value={text} onChange={(e) => setText(e.target.value)} autoFocus style={{ minHeight: 40 }} />
          <button className={`btn sm${ask === "to" ? "" : " danger"}`} disabled={busy}>{ask === "to" ? "Wyślij" : ask === "cancel" ? "Anuluj zamówienie" : "Oznacz jako zwrócone"}</button>
          <button type="button" className="btn sm ghost" onClick={() => setAsk(null)}>Nie</button>
        </form>
      )}

      {edit && (
        <form style={{ marginTop: 12 }} onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(() => api(`/api/admin/orders/${order.id}`, "PATCH", { full_name: f.get("full_name"), email: f.get("email"), phone: f.get("phone"), admin_note: f.get("admin_note") }), "Zapisano.").then(() => setEdit(false));
        }}>
          <div className="form-grid">
            <div><label htmlFor="full_name">Imię i nazwisko</label><input id="full_name" name="full_name" type="text" defaultValue={order.full_name} required /></div>
            <div><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" defaultValue={order.email} required /></div>
            <div><label htmlFor="phone">Telefon</label><input id="phone" name="phone" type="tel" defaultValue={order.phone ?? ""} /></div>
            <div className="full"><label htmlFor="admin_note">Notatka obsługi (widoczna tylko w panelu)</label><textarea id="admin_note" name="admin_note" defaultValue={order.admin_note ?? ""} /></div>
          </div>
          <button className="btn sm" style={{ marginTop: 10 }} disabled={busy}>Zapisz</button>
        </form>
      )}

      {isAdmin && ["paid", "conflict", "cancelled"].includes(order.status) && (
        <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
          <p className="note" style={{ marginTop: 0 }}>Anulowanie unieważnia bilety (kody QR przestaną działać) i zwraca miejsca do sprzedaży. Pieniądze zwracasz w panelu Mollie, potem oznacz zamówienie jako zwrócone.</p>
          <div className="row">
            {order.status !== "cancelled" && <button className="btn sm danger" disabled={busy} onClick={() => { setAsk("cancel"); setText(""); }}>Anuluj zamówienie…</button>}
            <button className="btn sm ghost" disabled={busy} onClick={() => { setAsk("refund"); setText(""); }}>Oznacz jako zwrócone…</button>
          </div>
        </div>
      )}
    </div>
  );
}
