"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";
import { parseBudgetLines, type Budget } from "@/lib/admin/profit";

const zl = (g: number) => (g / 100).toFixed(2).replace(".", ",").replace(",00", "");

export default function BudgetEditor({ eventId, budget, open }: { eventId: string; budget: Budget; open: boolean }) {
  const router = useRouter();
  const [text, setText] = useState(budget.items.map((i) => `${i.name}; ${zl(i.grosze)}`).join("\n"));
  const [royalty, setRoyalty] = useState(String(budget.royaltyPct));
  const [vat, setVat] = useState(String(budget.vatPct));
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const items = parseBudgetLines(text);
    if (!items) return setMsg({ t: "Każda linia musi mieć postać: nazwa; kwota (np. Sala; 12000)." });
    setBusy(true);
    const r = await api(`/api/admin/events/${eventId}/budget`, "POST", { items, royaltyPct: Number(royalty.replace(",", ".")), vatPct: Number(vat.replace(",", ".")) });
    setBusy(false);
    setMsg(r.ok ? { t: "Zapisano budżet.", ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }

  return (
    <details open={open} style={{ marginTop: 14 }}>
      <summary><b>Budżet (kwoty brutto)</b></summary>
      <p className="note">Jedna pozycja w linii: nazwa; kwota. Można wkleić dwie kolumny z arkusza. ZAiKS wpisz niżej jako procent, nie jako pozycję.</p>
      <textarea aria-label="Pozycje budżetu" value={text} onChange={(e) => setText(e.target.value)} rows={14} style={{ width: "100%", maxWidth: 560 }} />
      <div className="row" style={{ alignItems: "center", marginTop: 8 }}>
        <label htmlFor={`r-${eventId}`} style={{ margin: 0 }}>ZAiKS % przychodu netto</label>
        <input id={`r-${eventId}`} value={royalty} onChange={(e) => setRoyalty(e.target.value)} inputMode="decimal" style={{ width: 80 }} />
        <label htmlFor={`v-${eventId}`} style={{ margin: 0 }}>VAT na bilety %</label>
        <input id={`v-${eventId}`} value={vat} onChange={(e) => setVat(e.target.value)} inputMode="decimal" style={{ width: 80 }} />
        <button className="btn sm" type="button" disabled={busy} onClick={save}>Zapisz budżet</button>
      </div>
      {msg && <p className={msg.ok ? "msg ok" : "msg"} role="status">{msg.t}</p>}
    </details>
  );
}
