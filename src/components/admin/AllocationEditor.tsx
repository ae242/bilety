"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

type A = {
  id: string; kind: "group" | "partner" | "blocked"; status: "active" | "confirmed" | "released"; name: string; organization: string | null; nip: string | null;
  contact_name: string | null; contact_email: string | null; contact_phone: string | null; option_until: string | null; discount_pct: number;
  payment_method: string | null; paid: boolean; order_id: string | null; reported_revenue_grosze: number; notes: string | null;
};

const local = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
const PAY = ["przelew", "faktura VAT", "gotówka", "bezpłatne (zaproszenia)"];

export default function AllocationEditor({ a, seatCount, emailReady }: { a: A; seatCount: number; emailReady: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<null | "confirm" | "close">(null);
  const [sendEmail, setSendEmail] = useState(emailReady);
  const active = a.status === "active";
  const confirmedGroup = a.kind === "group" && a.status === "confirmed";

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const g = (k: string) => (f.get(k) as string | null) ?? undefined;
    const until = g("option_until");
    setBusy(true); setMsg(null);
    const r = await api(`/api/admin/allocations/${a.id}`, "PATCH", {
      name: g("name"), notes: g("notes") ?? null,
      ...(a.kind !== "blocked" ? { contact_name: g("contact_name"), contact_email: g("contact_email"), contact_phone: g("contact_phone") } : {}),
      ...(a.kind === "group" ? {
        organization: g("organization"), nip: g("nip"), payment_method: g("payment_method"), paid: f.get("paid") === "on",
        // Pola wyłączone w formularzu nie są wysyłane – serwer zostawia je bez zmian.
        ...(f.has("option_until") ? { option_until: until ? new Date(until).toISOString() : null } : {}),
        ...(f.has("discount_pct") ? { discount_pct: Number(String(g("discount_pct") || "0").replace(",", ".")) } : {}),
      } : {}),
      ...(a.kind === "partner" ? { reported_revenue_grosze: Math.round(Number(String(g("reported_revenue") || "0").replace(",", ".")) * 100) } : {}),
    });
    setBusy(false);
    const total = r.ok ? (r.data as { total?: number | null }).total : null;
    setMsg(r.ok ? { t: total != null ? `Zapisano. Ceny biletów przeliczone – zamówienie grupy: ${(total / 100).toLocaleString("pl-PL", { minimumFractionDigits: total % 100 ? 2 : 0, maximumFractionDigits: 2 })} zł.` : "Zapisano.", ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }

  async function confirmGroup() {
    setBusy(true); setMsg(null); setAsk(null);
    const r = await api<{ orderId: string; emailed: boolean; emailError: string | null }>(`/api/admin/allocations/${a.id}/confirm`, "POST", { sendEmail });
    setBusy(false);
    if (!r.ok) { setMsg({ t: r.message }); return; }
    setMsg({ t: `Bilety wystawione.${r.data.emailed ? ` Wysłane na ${a.contact_email}.` : r.data.emailError ? " E-mail nie został wysłany – pobierz PDF w zamówieniu." : ""}`, ok: true });
    router.refresh();
  }

  async function close() {
    setBusy(true); setMsg(null); setAsk(null);
    const r = await api<{ released: number }>(`/api/admin/allocations/${a.id}`, "DELETE");
    setBusy(false);
    setMsg(r.ok ? { t: `${r.data.released} miejsc wróciło do sprzedaży online.`, ok: true } : { t: r.message });
    router.refresh();
  }

  return (
    <form onSubmit={save}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Dane</h2>
        {a.order_id && <div className="row"><Link className="btn sm ghost" href={`/admin/zamowienia/${a.order_id}`}>Zamówienie z biletami</Link><a className="btn sm dark" href={`/api/admin/orders/${a.order_id}/pdf`}>Bilety PDF</a></div>}
      </div>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      {confirmedGroup && <p className="note" style={{ marginTop: 0 }}>Bilety są wystawione. Na planie sali możesz dodać wolne miejsca (od razu powstaną bilety) albo usunąć miejsca z grupy (bilety zostaną unieważnione). Zmiana rabatu przelicza ceny wszystkich biletów grupy – kody QR się nie zmieniają. Po zmianach wyślij bilety ponownie z zamówienia.</p>}
      <div className="form-grid">
        <div><label htmlFor="name">{a.kind === "partner" ? "Bileteria" : a.kind === "group" ? "Nazwa grupy" : "Powód blokady"}</label><input id="name" name="name" type="text" required defaultValue={a.name} /></div>
        {a.kind === "group" && <>
          <div><label htmlFor="organization">Instytucja / firma</label><input id="organization" name="organization" type="text" defaultValue={a.organization ?? ""} /></div>
          <div><label htmlFor="nip">NIP (do faktury)</label><input id="nip" name="nip" type="text" defaultValue={a.nip ?? ""} /></div>
        </>}
        {a.kind !== "blocked" && <>
          <div><label htmlFor="contact_name">Osoba kontaktowa</label><input id="contact_name" name="contact_name" type="text" defaultValue={a.contact_name ?? ""} /></div>
          <div><label htmlFor="contact_email">E-mail{a.kind === "group" ? " (na niego pójdą bilety)" : ""}</label><input id="contact_email" name="contact_email" type="email" defaultValue={a.contact_email ?? ""} /></div>
          <div><label htmlFor="contact_phone">Telefon</label><input id="contact_phone" name="contact_phone" type="tel" defaultValue={a.contact_phone ?? ""} /></div>
        </>}
        {a.kind === "group" && <>
          {active && <div><label htmlFor="option_until">Rezerwacja wstępna ważna do</label><input id="option_until" name="option_until" type="datetime-local" defaultValue={local(a.option_until)} /></div>}
          <div><label htmlFor="discount_pct">Rabat % (100 = zaproszenia)</label><input id="discount_pct" name="discount_pct" type="number" min={0} max={100} step={0.5} defaultValue={a.discount_pct} disabled={!(active || confirmedGroup)} /></div>
          <div><label htmlFor="payment_method">Forma płatności</label><select id="payment_method" name="payment_method" defaultValue={a.payment_method ?? ""}><option value="">—</option>{PAY.map((p) => <option key={p}>{p}</option>)}</select></div>
          <div className="check" style={{ alignSelf: "end" }}><input id="paid" name="paid" type="checkbox" defaultChecked={a.paid} /><label htmlFor="paid" style={{ margin: 0 }}>Grupa zapłaciła</label></div>
        </>}
        {a.kind === "partner" && <div><label htmlFor="reported_revenue">Przychód zgłoszony przez bileterię (zł)</label><input id="reported_revenue" name="reported_revenue" type="text" inputMode="decimal" defaultValue={(a.reported_revenue_grosze / 100).toFixed(2).replace(".", ",")} /></div>}
        <div className="full"><label htmlFor="notes">Notatki</label><textarea id="notes" name="notes" defaultValue={a.notes ?? ""} /></div>
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn sm" disabled={busy}>Zapisz dane</button>
        {a.kind === "group" && active && <button type="button" className="btn sm ok2" disabled={busy || !seatCount} onClick={() => setAsk("confirm")}>Potwierdź i wystaw bilety ({seatCount})</button>}
        {active && seatCount > 0 && <button type="button" className="btn sm ghost" disabled={busy} onClick={() => setAsk("close")}>{a.kind === "partner" ? "Zamknij pulę – zwróć niesprzedane" : a.kind === "group" ? "Anuluj rezerwację – zwolnij miejsca" : "Zdejmij blokadę"}</button>}
      </div>
      {ask === "confirm" && (
        <div className="toolbar">
          <span className="grow" style={{ fontSize: 14 }}>Wystawić {seatCount} biletów dla „{a.name}”? Zapisz wcześniej zmiany w danych. Po potwierdzeniu miejsc nie można już zmieniać (najwyżej anulować całe zamówienie).</span>
          <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={sendEmail} disabled={!emailReady} onChange={(e) => setSendEmail(e.target.checked)} />wyślij na {a.contact_email || "e-mail kontaktowy"}{!emailReady && " (e-mail nieskonfigurowany)"}</label>
          <button type="button" className="btn sm ok2" disabled={busy} onClick={confirmGroup}>Tak, wystaw bilety</button>
          <button type="button" className="btn sm ghost" onClick={() => setAsk(null)}>Nie</button>
        </div>
      )}
      {ask === "close" && (
        <div className="toolbar">
          <span className="grow" style={{ fontSize: 14 }}>{a.kind === "partner" ? "Wszystkie niesprzedane miejsca wrócą do sprzedaży online. Sprzedane przez bileterię zostaną." : "Wszystkie miejsca wrócą do sprzedaży online."}</span>
          <button type="button" className="btn sm danger" disabled={busy} onClick={close}>Tak, zwolnij</button>
          <button type="button" className="btn sm ghost" onClick={() => setAsk(null)}>Nie</button>
        </div>
      )}
    </form>
  );
}
