"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

/** Przyciski w zakładce Newsletter: przeniesienie zgód z zamówień i czyszczenie niepotwierdzonych zapisów. */
export function SyncConsents() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  return (
    <div>
      <button className="btn sm" disabled={busy} onClick={async () => {
        setBusy(true); setMsg(null);
        const r = await api<{ done: number; failed: number }>("/api/admin/newsletter", "POST", { action: "sync" });
        setBusy(false);
        if (r.ok) { const { done, failed } = r.data; setMsg({ t: `Przeniesiono do MailerLite: ${done}${failed ? `, błędów: ${failed}` : ""}.`, ok: true }); router.refresh(); }
        else setMsg({ t: r.message });
      }}>{busy ? "Przenoszę…" : "Przenieś zgody z zamówień do MailerLite"}</button>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status" style={{ marginTop: 8 }}>{msg.t}</div>}
    </div>
  );
}

export function CleanupGroup({ groupId, name, count }: { groupId: string; name: string; count: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (msg) return <span className="note">{msg}</span>;
  if (!sure) return <button className="btn sm ghost" onClick={() => setSure(true)}>Usuń niepotwierdzone ({count})</button>;
  return (
    <span className="row" style={{ gap: 6 }}>
      <span className="note">Usunąć na stałe {count} niepotwierdzonych z „{name}”?</span>
      <button className="btn sm" disabled={busy} onClick={async () => {
        setBusy(true);
        const r = await api<{ deleted: number }>("/api/admin/newsletter", "POST", { action: "cleanup", groupId });
        setBusy(false);
        setMsg(r.ok ? `Usunięto ${r.data.deleted}.` : r.message);
        if (r.ok) router.refresh();
      }}>{busy ? "Usuwam…" : "Tak, usuń"}</button>
      <button className="btn sm ghost" disabled={busy} onClick={() => setSure(false)}>Anuluj</button>
    </span>
  );
}
