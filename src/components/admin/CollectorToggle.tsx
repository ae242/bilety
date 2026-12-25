"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

/** Bilety kolekcjonerskie włącza się osobno dla każdego koncertu (domyślnie wyłączone). */
export default function CollectorToggle({ eventId, title, enabled }: { eventId: string; title: string; enabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function toggle(on: boolean) {
    setBusy(true); setErr("");
    const r = await api(`/api/admin/events/${eventId}/settings`, "POST", { collector_enabled: on });
    setBusy(false);
    if (!r.ok) { setErr(r.message); return; }
    router.refresh();
  }
  return (
    <div style={{ margin: "10px 0" }}>
      <label className="check" style={{ margin: 0, flexDirection: "row", fontWeight: 600 }}>
        <input type="checkbox" checked={enabled} disabled={busy} onChange={(e) => toggle(e.target.checked)} aria-label={`Bilety kolekcjonerskie – ${title}`} />
        Bilety kolekcjonerskie z wysyłką: {busy ? "zapisuję…" : enabled ? "włączone" : "wyłączone"}
      </label>
      <span className="note">Drukowany bilet (DL) do Paczkomatu lub kurierem – w sprzedaży online i w rezerwacjach tylko dla tego koncertu.</span>
      {err && <div className="msg" role="status">{err}</div>}
    </div>
  );
}
