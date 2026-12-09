"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

/** „Usuń” z potwierdzeniem w miejscu (bez okienek przeglądarki). */
export default function DeleteButton({ url, method = "POST", what, warning, redirectTo, small = true }: {
  url: string; method?: "POST" | "DELETE"; what: string; warning?: string; redirectTo?: string; small?: boolean;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function go() {
    setBusy(true); setErr(null);
    const r = await api(url, method, method === "POST" ? {} : undefined);
    setBusy(false);
    if (!r.ok) { setErr(r.message); setAsk(false); return; }
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  if (!ask) return (
    <span className="del">
      <button type="button" className={`btn ${small ? "sm " : ""}ghost del-btn`} onClick={() => { setAsk(true); setErr(null); }} aria-label={`Usuń: ${what}`}>Usuń</button>
      {err && <span className="del-err" role="alert">{err}</span>}
    </span>
  );
  return (
    <span className="del del-ask" role="group" aria-label={`Potwierdź usunięcie: ${what}`}>
      <span className="del-q">Usunąć „{what}”?{warning ? ` ${warning}` : ""}</span>
      <button type="button" className="btn sm danger" disabled={busy} onClick={go}>Tak, usuń</button>
      <button type="button" className="btn sm ghost" disabled={busy} onClick={() => setAsk(false)}>Nie</button>
    </span>
  );
}
