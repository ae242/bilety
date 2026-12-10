"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

type State = "pending" | "scheduled" | "published" | "paused" | "rejected";

/** Przyciski decyzji dla artykułu do publikacji. */
export default function ArticleActions({ slug, state }: { slug: string; state: State }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pick, setPick] = useState(false);
  const [at, setAt] = useState("");
  const run = async (action: string, extra: Record<string, unknown> = {}) => {
    setBusy(true); setMsg(null);
    const r = await api<{ publish_at: string | null }>("/api/admin/articles", "POST", { action, slug, ...extra });
    setBusy(false);
    if (r.ok) { setPick(false); router.refresh(); } else setMsg(r.message === "PAST_DATE" ? "Ta data już minęła." : r.message);
  };
  return (
    <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
      {(state === "pending" || state === "paused" || state === "rejected") && <button className="btn sm" disabled={busy} onClick={() => run("approve")}>Zatwierdź – najbliższy termin</button>}
      {state === "scheduled" && <button className="btn sm ghost" disabled={busy} onClick={() => run("approve")}>Przesuń na najbliższy wolny termin</button>}
      {state !== "published" && <button className="btn sm ghost" disabled={busy} onClick={() => setPick((x) => !x)}>Wybierz datę…</button>}
      {(state === "scheduled" || state === "published") && <button className="btn sm ghost" disabled={busy} onClick={() => run("pause")}>{state === "published" ? "Wycofaj ze strony" : "Wstrzymaj"}</button>}
      {state === "pending" && <button className="btn sm ghost" disabled={busy} onClick={() => run("reject")}>Odrzuć</button>}
      {(state === "paused" || state === "rejected") && <button className="btn sm ghost" disabled={busy} onClick={() => run("reset")}>Przywróć do akceptacji</button>}
      {pick && (
        <span className="row" style={{ gap: 6 }}>
          <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} aria-label="Data i godzina publikacji (czas polski)" />
          <button className="btn sm" disabled={busy || !at} onClick={() => run("approve_at", { at: new Date(at).toISOString() })}>Zatwierdź na ten termin</button>
        </span>
      )}
      {msg && <span className="msg" role="status">{msg}</span>}
    </div>
  );
}
