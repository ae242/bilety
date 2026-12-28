"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

/** Akcje przy paczce: druk biletów DL (tylko bilety), numer przesyłki, „wysłane” z mailem do klienta, cofnięcie. */
export default function ShipActions({ kind, id, shipped, tracking, pickup }: { kind: "tickets" | "shop"; id: string; shipped: boolean; tracking: string | null; pickup?: boolean }) {
  const router = useRouter();
  const [no, setNo] = useState(tracking ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  async function mark(v: boolean) {
    if (!v && !confirm(pickup ? "Cofnąć oznaczenie wydania?" : "Cofnąć oznaczenie wysyłki?")) return;
    setBusy(true); setMsg(null);
    const r = await api<{ emailed: boolean; emailError: string | null }>("/api/admin/shipping", "POST", { kind, id, shipped: v, tracking: no || undefined, notify: true });
    setBusy(false);
    if (!r.ok) { setMsg({ t: r.message }); return; }
    setMsg({ ok: true, t: pickup ? (v ? "Oznaczono jako wydane." : "Cofnięto oznaczenie.") : v ? (r.data.emailed ? "Oznaczono jako wysłane, klient dostał maila." : `Oznaczono jako wysłane. Mail nie wyszedł${r.data.emailError ? `: ${r.data.emailError}` : ""}.`) : "Cofnięto oznaczenie." });
    router.refresh();
  }
  return (
    <div style={{ display: "grid", gap: 6 }}>
      {kind === "tickets" && <div className="row" style={{ gap: 6 }}>
        <a className="btn sm" href={`/api/admin/orders/${id}/dl`} target="_blank" rel="noreferrer">Drukuj bilety DL</a>
        <a className="btn sm ghost" href={`/api/admin/orders/${id}/dl?blank=1`} target="_blank" rel="noreferrer" title="Tylko kod QR i miejsce na sali – do druku na gotowym blankiecie">Na blankiet</a>
      </div>}
      {shipped ? (
        <div className="row" style={{ gap: 6, alignItems: "center" }}><span className="pill ok">{pickup ? "Wydane" : "Wysłane"}{tracking ? ` · ${tracking}` : ""}</span><button type="button" className="btn sm ghost" disabled={busy} onClick={() => mark(false)}>Cofnij</button></div>
      ) : (
        <div className="row" style={{ gap: 6 }}>
          {!pickup && <input type="text" aria-label="Numer przesyłki" placeholder="Nr przesyłki (opcjonalnie)" value={no} onChange={(e) => setNo(e.target.value)} maxLength={60} style={{ minHeight: 36, maxWidth: 200 }} />}
          <button type="button" className="btn sm ok2" disabled={busy} onClick={() => mark(true)}>{pickup ? "Wydane" : "Wysłane"}</button>
        </div>
      )}
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status" style={{ margin: 0 }}>{msg.t}</div>}
    </div>
  );
}
