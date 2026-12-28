"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AdminSeatMap, { type PickedSeat } from "./AdminSeatMap";
import { api } from "./api";
import { COLLECTOR_FEE_GROSZE } from "@/lib/collector";
import DeliveryFields, { deliveryFromForm, type ShipOption } from "../DeliveryFields";

type Ev = {
  id: string; title: string; when: string; ga: boolean; collector: boolean; free: number; price: number;
  levels: { id: string; name: string; stage: [number, number, number, number]; stageLabel?: string }[]; seatRadius: number;
  categories: { code: string; name: string; price_grosze: number; color: string }[];
};
const zl = (g: number) => (g / 100).toLocaleString("pl-PL", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " zł";

/** Nowa rezerwacja 24 h: koncert z otwartą sprzedażą, liczba biletów albo miejsca na planie, dane klienta. */
export default function ReservationForm({ events, hours, shipping = [] }: { events: Ev[]; hours: number; shipping?: ShipOption[] }) {
  const router = useRouter();
  const [evId, setEvId] = useState(events[0]?.id ?? "");
  const [qty, setQty] = useState(2);
  const [seats, setSeats] = useState<PickedSeat[]>([]);
  const [f, setF] = useState({ fullName: "", email: "", phone: "", note: "" });
  const [send, setSend] = useState(true);
  const [ship, setShip] = useState({ code: "email", price: 0 });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean; link?: string } | null>(null);
  const ev = events.find((e) => e.id === evId);
  const shipOptions = ev?.collector ? shipping : [];

  if (!events.length) return <p className="note">Żaden koncert nie ma teraz otwartej sprzedaży online. Rezerwację można założyć dopiero po otwarciu sprzedaży (Wydarzenia → ustawienia koncertu).</p>;

  const count = ev?.ga ? qty : seats.length;
  const total = ev?.ga ? qty * (ev?.price ?? 0) : seats.reduce((t, s) => t + s.price, 0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const delivery = shipOptions.length ? deliveryFromForm(new FormData(e.currentTarget)) : undefined;
    if (!ev) return;
    if (!ev.ga && !seats.length) { setMsg({ t: "Zaznacz miejsca na planie sali." }); return; }
    setBusy(true); setMsg(null);
    const r = await api<{ id: string; link: string; emailed: boolean; emailError: string | null }>("/api/admin/reservations", "POST", {
      action: "create", eventId: ev.id, ...(ev.ga ? { qty } : { seatIds: seats.map((s) => s.id) }),
      fullName: f.fullName, email: f.email, phone: f.phone || undefined, note: f.note || undefined, send, delivery,
    });
    setBusy(false);
    if (!r.ok) { setMsg({ t: r.message }); return; }
    setMsg({
      ok: true, link: r.data.link,
      t: r.data.emailed ? `Rezerwacja założona. Link do płatności wysłany na ${f.email}. Miejsca czekają ${hours} h.`
        : send ? `Rezerwacja założona, ale mail nie wyszedł (${r.data.emailError}). Skopiuj link i wyślij go klientowi sam.` : "Rezerwacja założona. Skopiuj link i wyślij go klientowi.",
    });
    setF({ fullName: "", email: "", phone: "", note: "" }); setSeats([]);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card" style={{ display: "grid", gap: 14 }}>
      <h2 style={{ margin: 0 }}>Nowa rezerwacja</h2>
      <p className="note" style={{ margin: 0 }}>Klient dostanie maila z linkiem do płatności ważnym {hours} h. Do tego czasu miejsc nie kupi nikt inny. Po płatności bilety wyjdą automatycznie, bez płatności miejsca same wrócą do sprzedaży.</p>
      <div><label htmlFor="rz-ev">Koncert</label>
        <select id="rz-ev" value={evId} onChange={(e) => { setEvId(e.target.value); setSeats([]); setShip({ code: "email", price: 0 }); }}>
          {events.map((e) => <option key={e.id} value={e.id}>{e.title} · {e.when} · wolnych {e.free}</option>)}
        </select>
      </div>
      {ev?.ga ? (
        <div style={{ maxWidth: 240 }}><label htmlFor="rz-qty">Liczba biletów (po {zl(ev.price)})</label>
          <input id="rz-qty" type="number" min={1} max={Math.min(50, ev.free)} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} required />
        </div>
      ) : ev ? (
        <div>
          <AdminSeatMap key={ev.id} eventId={ev.id} levels={ev.levels} seatRadius={ev.seatRadius} categories={ev.categories} select={setSeats} />
          {seats.length > 0 && <p className="note">{seats.map((s) => s.label).join(" · ")}</p>}
        </div>
      ) : null}
      <div className="grid2" style={{ gap: 12 }}>
        <div><label htmlFor="rz-name">Imię i nazwisko</label><input id="rz-name" type="text" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} required minLength={3} maxLength={120} autoComplete="off" /></div>
        <div><label htmlFor="rz-email">E-mail klienta</label><input id="rz-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required maxLength={200} autoComplete="off" /></div>
        <div><label htmlFor="rz-phone">{ship.code === "email" ? "Telefon (opcjonalnie)" : "Telefon (wymagany do wysyłki)"}</label><input id="rz-phone" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={30} required={ship.code !== "email"} minLength={ship.code !== "email" ? 9 : undefined} autoComplete="off" /></div>
        <div><label htmlFor="rz-note">Notatka dla obsługi (opcjonalnie)</label><input id="rz-note" type="text" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={1000} placeholder="np. mail z 11.12, prosi o miejsca obok siebie" /></div>
      </div>
      {shipOptions.length > 0 && <DeliveryFields key={evId} options={shipOptions} allowEmail onMethod={(code, price) => setShip({ code, price })} />}
      <label className="row" style={{ gap: 8, alignItems: "center" }}><input type="checkbox" checked={send} onChange={(e) => setSend(e.target.checked)} style={{ width: "auto" }} /> Wyślij klientowi maila z linkiem do płatności</label>
      <div className="row" style={{ alignItems: "center", gap: 14 }}>
        <button className="btn" disabled={busy || !count}>{busy ? "Zakładam…" : `Zarezerwuj ${count} ${count === 1 ? "bilet" : count < 5 && count > 1 ? "bilety" : "biletów"}${ship.code !== "email" ? " kolekcjonerskie" : ""} · ${zl(total + ship.price + (ship.code !== "email" ? COLLECTOR_FEE_GROSZE * count : 0))}`}</button>
      </div>
      {msg && (
        <div className={msg.ok ? "msg ok" : "msg"} role="status">
          {msg.t}
          {msg.link && <div className="row" style={{ marginTop: 8, gap: 8, alignItems: "center" }}><code style={{ wordBreak: "break-all", fontSize: 12 }}>{msg.link}</code><button type="button" className="btn sm ghost" onClick={() => navigator.clipboard.writeText(msg.link!)}>Kopiuj link</button></div>}
        </div>
      )}
    </form>
  );
}
