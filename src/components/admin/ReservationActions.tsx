"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

/** Akcje przy rezerwacji 24 h: kopiuj link, wyślij ponownie, przedłuż, anuluj. */
export default function ReservationActions({ id, link, open }: { id: string; link: string; open: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [msg, setMsg] = useState("");
  async function act(action: "resend" | "extend" | "cancel", done: string) {
    setBusy(true); setMsg("");
    const r = await api<{ emailed?: boolean }>("/api/admin/reservations", "POST", { action, id });
    setBusy(false); setAsk(false);
    setMsg(r.ok ? (action === "extend" && r.data.emailed === false ? "Przedłużono, ale mail nie wyszedł – wyślij link ponownie." : done) : r.message);
    router.refresh();
  }
  return (
    <div className="row" style={{ gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
      <button type="button" className="btn sm ghost" onClick={async () => { await navigator.clipboard.writeText(link); setMsg("Link skopiowany."); }}>Kopiuj link</button>
      {open && <>
        <button type="button" className="btn sm ghost" disabled={busy} onClick={() => act("resend", "Link wysłany ponownie.")}>Wyślij ponownie</button>
        <button type="button" className="btn sm ghost" disabled={busy} onClick={() => act("extend", "Przedłużono o 24 h, klient dostał maila.")}>Przedłuż o 24 h</button>
        {ask
          ? <><button type="button" className="btn sm danger" disabled={busy} onClick={() => act("cancel", "Anulowano, miejsca wróciły do sprzedaży.")}>Tak, anuluj</button><button type="button" className="btn sm ghost" onClick={() => setAsk(false)}>Nie</button></>
          : <button type="button" className="btn sm ghost" disabled={busy} onClick={() => setAsk(true)}>Anuluj…</button>}
      </>}
      {msg && <span className="note" role="status" style={{ width: "100%", textAlign: "right" }}>{msg}</span>}
    </div>
  );
}
