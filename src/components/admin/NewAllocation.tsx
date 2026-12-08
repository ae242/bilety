"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

const LABEL = { group: ["Nowa rezerwacja grupowa", "Nazwa grupy (np. Szkoła Muzyczna nr 2)"], partner: ["Nowa pula dla bileterii", "Bileteria (np. eBilet, Going., Biletyna, Ticketmaster)"], blocked: ["Nowa blokada", "Powód (np. realizacja TV, miejsca techniczne, goście)"] } as const;

export default function NewAllocation({ kind, events }: { kind: "group" | "partner" | "blocked"; events: { id: string; label: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!open) return <button className="btn sm" onClick={() => setOpen(true)}>+ {LABEL[kind][0]}</button>;
  return (
    <form className="card" style={{ width: "100%", marginBottom: 16 }} onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const until = f.get("option_until") as string | null;
      setBusy(true); setMsg("");
      const r = await api<{ id: string }>("/api/admin/allocations", "POST", {
        kind, event_id: f.get("event_id"), name: f.get("name"),
        ...(kind === "group" ? { option_until: until ? new Date(until).toISOString() : null, contact_name: f.get("contact_name"), contact_email: f.get("contact_email") } : {}),
      });
      if (r.ok) { router.push(`/admin/przydzial/${r.data.id}`); return; }
      setBusy(false); setMsg(r.message);
    }}>
      <h2>{LABEL[kind][0]}</h2>
      {msg && <div className="msg">{msg}</div>}
      <div className="form-grid">
        <div><label htmlFor="event_id">Koncert</label><select id="event_id" name="event_id" required>{events.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</select></div>
        <div><label htmlFor="name">{LABEL[kind][1]}</label><input id="name" name="name" type="text" required maxLength={120} /></div>
        {kind === "group" && <>
          <div><label htmlFor="contact_name">Osoba kontaktowa</label><input id="contact_name" name="contact_name" type="text" /></div>
          <div><label htmlFor="contact_email">E-mail (na niego pójdą bilety)</label><input id="contact_email" name="contact_email" type="email" /></div>
          <div><label htmlFor="option_until">Rezerwacja wstępna ważna do</label><input id="option_until" name="option_until" type="datetime-local" defaultValue={new Date(Date.now() + 7 * 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)} /></div>
        </>}
      </div>
      <p className="note">Po utworzeniu zaznaczysz miejsca na planie sali.</p>
      <div className="row"><button className="btn sm" disabled={busy}>{busy ? "Tworzę…" : "Utwórz i wybierz miejsca"}</button><button type="button" className="btn sm ghost" onClick={() => setOpen(false)}>Anuluj</button></div>
    </form>
  );
}
