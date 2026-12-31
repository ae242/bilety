"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

/** Konto, na które grupy przelewają pieniądze – trafia do maila potwierdzającego rezerwację. */
export default function BankAccount({ value, canEdit, target = "group" }: { value: string; canEdit: boolean; target?: "group" | "donation" }) {
  const id = `bank-${target}`;
  const router = useRouter();
  const [v, setV] = useState(value);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  return (
    <form className="card" style={{ marginBottom: 16 }} onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(null);
      const r = await api("/api/admin/bank-account", "POST", { account: v, target });
      setBusy(false);
      setMsg(r.ok ? { t: "Zapisano.", ok: true } : { t: r.message });
      if (r.ok) router.refresh();
    }}>
      <label htmlFor={id}>{target === "donation" ? "Numer konta do darowizn (strona „Wesprzyj nas”)" : "Numer konta do przelewów (dla rezerwacji grupowych)"}</label>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <input id={id} type="text" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} disabled={!canEdit} placeholder="26 cyfr" maxLength={40} autoComplete="off" style={{ flex: "1 1 280px", maxWidth: 420 }} />
        {canEdit && <button className="btn sm" disabled={busy}>Zapisz konto</button>}
      </div>
      {!value && target === "group" && <p className="note" style={{ margin: "6px 0 0" }}>Bez numeru konta nie wyślesz potwierdzenia rezerwacji z płatnością przelewem.</p>}
      {!canEdit && <p className="note" style={{ margin: "6px 0 0" }}>Numer konta może zmienić tylko administrator.</p>}
      {msg && <div className={msg.ok ? "msg ok" : "msg"} role="status">{msg.t}</div>}
    </form>
  );
}
