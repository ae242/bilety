"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

/** Przydział biletów nienumerowanych: dodaj / zwróć liczbę, sprzedaż bileterii jako liczba. */
export default function GaAllocation({ id, kind, status, count, sold, free, isAdmin }: {
  id: string; kind: "group" | "partner" | "blocked"; status: "active" | "confirmed" | "released"; count: number; sold: number; free: number; isAdmin: boolean;
}) {
  const router = useRouter();
  const [add, setAdd] = useState("");
  const [rel, setRel] = useState("");
  const [soldVal, setSoldVal] = useState(String(sold));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const confirmedGroup = kind === "group" && status === "confirmed";
  const editable = status === "active" || (confirmedGroup && isAdmin);
  const n = (s: string) => Math.max(0, Math.floor(Number(s) || 0));

  async function go(payload: object, done: string) {
    setBusy(true); setMsg(null);
    const r = await api(`/api/admin/allocations/${id}/ga`, "POST", payload);
    setBusy(false);
    setMsg(r.ok ? { t: done, ok: true } : { t: r.message });
    if (r.ok) { setAdd(""); setRel(""); router.refresh(); }
  }

  return (
    <section className="card" aria-label="Bilety w przydziale">
      <h2 style={{ marginTop: 0 }}>Bilety nienumerowane</h2>
      <p className="note" style={{ marginTop: 0 }}>Na ten koncert nie ma planu sali – przydzielasz liczbę biletów. Wolnych do sprzedaży online: <b>{free}</b>.</p>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      {!editable ? <p className="note">{status === "released" ? "Przydział jest zamknięty." : "Zmiany po wystawieniu biletów może robić tylko administrator."}</p> : (
        <div className="form-grid">
          <div>
            <label htmlFor="ga-add">{confirmedGroup ? "Dodaj bilety (od razu wystawione)" : "Dodaj do przydziału"}</label>
            <div className="row"><input id="ga-add" type="text" inputMode="numeric" value={add} onChange={(e) => setAdd(e.target.value)} placeholder="liczba" style={{ width: 110 }} />
              <button className="btn sm" disabled={busy || !n(add) || n(add) > free} onClick={() => go({ action: "add", qty: n(add) }, `Dodano ${n(add)} biletów.`)}>Dodaj</button></div>
          </div>
          <div>
            <label htmlFor="ga-rel">{confirmedGroup ? "Usuń bilety z grupy (unieważnij)" : "Zwróć do sprzedaży online"}</label>
            <div className="row"><input id="ga-rel" type="text" inputMode="numeric" value={rel} onChange={(e) => setRel(e.target.value)} placeholder="liczba" style={{ width: 110 }} />
              <button className={`btn sm ${confirmedGroup ? "danger" : "ghost"}`} disabled={busy || !n(rel) || n(rel) > (kind === "partner" ? count - sold : count)} onClick={() => go({ action: "release", qty: n(rel) }, confirmedGroup ? `Unieważniono ${n(rel)} biletów.` : `${n(rel)} biletów wróciło do sprzedaży online.`)}>{confirmedGroup ? "Usuń" : "Zwróć"}</button></div>
          </div>
          {kind === "partner" && (
            <div>
              <label htmlFor="ga-sold">Sprzedane przez bileterię (razem)</label>
              <div className="row"><input id="ga-sold" type="text" inputMode="numeric" value={soldVal} onChange={(e) => setSoldVal(e.target.value)} style={{ width: 110 }} />
                <button className="btn sm ghost" disabled={busy || n(soldVal) > count || n(soldVal) === sold} onClick={() => go({ action: "sold", total: n(soldVal) }, `Zapisano: sprzedane ${n(soldVal)} z ${count}.`)}>Zapisz</button></div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
