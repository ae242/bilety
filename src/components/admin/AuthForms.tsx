"use client";
import { useState } from "react";
import { api } from "./api";

export function LoginForm() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setMsg("");
    const r = await api("/api/admin/login", "POST", { email: f.get("email"), password: f.get("password") });
    if (r.ok) { window.location.href = new URLSearchParams(location.search).get("next")?.startsWith("/admin") ? new URLSearchParams(location.search).get("next")! : "/admin"; return; }
    setBusy(false); setMsg(r.message);
  }
  return (
    <form onSubmit={submit}>
      {msg && <div className="msg" role="alert">{msg}</div>}
      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" required autoComplete="username" autoFocus />
      <label htmlFor="password">Hasło</label>
      <input id="password" name="password" type="password" required autoComplete="current-password" />
      <button className="btn block" style={{ marginTop: 18 }} disabled={busy}>{busy ? "Loguję…" : "Zaloguj się"}</button>
    </form>
  );
}

export function SetupForm() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("password2")) { setMsg("Hasła nie są takie same."); return; }
    setBusy(true); setMsg("");
    const r = await api("/api/admin/setup", "POST", { token: f.get("token"), email: f.get("email"), name: f.get("name"), password: f.get("password") });
    if (r.ok) { window.location.href = "/admin"; return; }
    setBusy(false); setMsg(r.message);
  }
  return (
    <form onSubmit={submit}>
      {msg && <div className="msg" role="alert">{msg}</div>}
      <label htmlFor="token">Kod konfiguracji (ADMIN_SETUP_TOKEN z Vercela)</label>
      <input id="token" name="token" type="password" required autoComplete="off" />
      <label htmlFor="name">Imię i nazwisko</label>
      <input id="name" name="name" type="text" required minLength={2} autoComplete="name" />
      <label htmlFor="email">E-mail (login)</label>
      <input id="email" name="email" type="email" required autoComplete="username" />
      <label htmlFor="password">Hasło (min. 12 znaków, litery i cyfry)</label>
      <input id="password" name="password" type="password" required minLength={12} autoComplete="new-password" />
      <label htmlFor="password2">Powtórz hasło</label>
      <input id="password2" name="password2" type="password" required minLength={12} autoComplete="new-password" />
      <button className="btn block" style={{ marginTop: 18 }} disabled={busy}>{busy ? "Tworzę konto…" : "Utwórz konto administratora"}</button>
    </form>
  );
}

export function LogoutButton() {
  return <button className="btn ghost sm" onClick={async () => { await api("/api/admin/logout"); window.location.href = "/admin/login"; }}>Wyloguj</button>;
}

export function PasswordForm() {
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("next") !== f.get("next2")) { setMsg({ t: "Nowe hasła nie są takie same." }); return; }
    const r = await api("/api/admin/account/password", "POST", { current: f.get("current"), next: f.get("next") });
    if (r.ok) { setMsg({ t: "Hasło zmienione. Zaloguj się ponownie.", ok: true }); setTimeout(() => (window.location.href = "/admin/login"), 1500); }
    else setMsg({ t: r.message });
  }
  return (
    <form onSubmit={submit} style={{ maxWidth: 420 }}>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`}>{msg.t}</div>}
      <label htmlFor="current">Obecne hasło</label><input id="current" name="current" type="password" required autoComplete="current-password" />
      <label htmlFor="next">Nowe hasło (min. 12 znaków, litery i cyfry)</label><input id="next" name="next" type="password" required minLength={12} autoComplete="new-password" />
      <label htmlFor="next2">Powtórz nowe hasło</label><input id="next2" name="next2" type="password" required minLength={12} autoComplete="new-password" />
      <button className="btn" style={{ marginTop: 16 }}>Zmień hasło</button>
    </form>
  );
}
