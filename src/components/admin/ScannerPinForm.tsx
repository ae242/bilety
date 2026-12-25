"use client";
import { useState } from "react";
import { api } from "./api";

export default function ScannerPinForm() {
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  return (
    <form className="card" style={{ marginTop: 20, maxWidth: 720 }} onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const f = new FormData(form);
      if (f.get("pin") !== f.get("pin2")) return setMsg({ t: "Wpisane PIN-y różnią się." });
      const r = await api("/api/admin/scanner-pin", "POST", { pin: f.get("pin") });
      setMsg(r.ok ? { t: "Nowy PIN zapisany. Działa od razu przy kolejnym logowaniu do skanera.", ok: true } : { t: r.message });
      if (r.ok) form.reset();
    }}>
      <h2>PIN do skanera</h2>
      <p className="note">Wspólny PIN obsługi wejścia (/skaner). Od 6 do 12 cyfr. Telefony już zalogowane pozostają zalogowane do 14 godzin.</p>
      <div className="form-grid">
        <div><label htmlFor="sp-pin">Nowy PIN</label><input id="sp-pin" name="pin" type="password" inputMode="numeric" pattern="\d{6,12}" required autoComplete="new-password" /></div>
        <div><label htmlFor="sp-pin2">Powtórz PIN</label><input id="sp-pin2" name="pin2" type="password" inputMode="numeric" pattern="\d{6,12}" required autoComplete="new-password" /></div>
      </div>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      <button className="btn sm" style={{ marginTop: 14 }}>Zmień PIN</button>
    </form>
  );
}
