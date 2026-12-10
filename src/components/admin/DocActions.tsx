"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

/** Paragon/faktura z Firmino: podgląd PDF i (ponowne) wystawienie z wysyłką do klienta. */
export default function DocActions({ id, issued }: { id: string; issued: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  return (
    <div>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      <div className="row">
        {issued && <a className="btn sm dark" href={`/api/admin/orders/${id}/document`} target="_blank" rel="noreferrer">Pobierz PDF</a>}
        <button className="btn sm" disabled={busy} onClick={async () => {
          setBusy(true); setMsg(null);
          const r = await api(`/api/admin/orders/${id}/document`, "POST", {});
          setBusy(false);
          setMsg(r.ok ? { t: "Dokument wysłany klientowi.", ok: true } : { t: (r as { message: string }).message });
          if (r.ok) router.refresh();
        }}>{issued ? "Wyślij dokument klientowi" : "Wystaw i wyślij dokument"}</button>
      </div>
    </div>
  );
}
