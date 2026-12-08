"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";

type U = { id: string; email: string; name: string; role: "admin" | "staff"; active: boolean; created_at: string; last_login_at: string | null; locked_until: string | null };
const d = (s: string | null) => (s ? new Date(s).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

export default function UsersAdmin({ users, meId }: { users: U[]; meId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [pw, setPw] = useState<string | null>(null);
  const [pwVal, setPwVal] = useState("");

  async function patch(id: string, body: Record<string, unknown>, done: string) {
    const r = await api(`/api/admin/users/${id}`, "PATCH", body);
    setMsg(r.ok ? { t: done, ok: true } : { t: r.message });
    if (r.ok) router.refresh();
  }

  return (
    <>
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Osoba</th><th>Rola</th><th>Ostatnie logowanie</th><th>Status</th><th>Działania</th></tr></thead>
          <tbody>
            {users.map((u) => {
              const locked = u.locked_until && new Date(u.locked_until) > new Date();
              return (
                <tr key={u.id}>
                  <td>{u.name}{u.id === meId && " (Ty)"}<span className="sub">{u.email}</span></td>
                  <td>
                    <select aria-label={`Rola: ${u.name}`} defaultValue={u.role} style={{ minHeight: 36, width: "auto", fontSize: 14 }} onChange={(e) => patch(u.id, { role: e.target.value }, "Rola zmieniona.")}>
                      <option value="admin">administrator</option><option value="staff">obsługa</option>
                    </select>
                  </td>
                  <td>{d(u.last_login_at)}</td>
                  <td><span className={`badge ${u.active ? "b-paid" : "b-cancelled"}`}>{u.active ? "aktywny" : "wyłączony"}</span>{locked && <span className="sub">zablokowany po błędnych hasłach</span>}</td>
                  <td>
                    <div className="row">
                      <button className="btn sm ghost" onClick={() => { setPw(u.id); setPwVal(""); }}>Nowe hasło</button>
                      {u.id !== meId && <button className="btn sm ghost" onClick={() => patch(u.id, { active: !u.active }, u.active ? "Konto wyłączone i wylogowane." : "Konto włączone.")}>{u.active ? "Wyłącz" : "Włącz"}</button>}
                      {locked && <button className="btn sm ghost" onClick={() => patch(u.id, { unlock: true }, "Odblokowano.")}>Odblokuj</button>}
                    </div>
                    {pw === u.id && (
                      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); patch(u.id, { password: pwVal }, `Hasło dla ${u.email} ustawione. Przekaż je osobiście lub telefonicznie.`).then(() => setPw(null)); }}>
                        <input aria-label="Nowe hasło" className="grow" type="text" minLength={12} required value={pwVal} onChange={(e) => setPwVal(e.target.value)} placeholder="min. 12 znaków, litery i cyfry" autoComplete="off" style={{ minHeight: 38 }} />
                        <button className="btn sm">Ustaw</button><button type="button" className="btn sm ghost" onClick={() => setPw(null)}>Anuluj</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form className="card" style={{ marginTop: 20, maxWidth: 720 }} onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const r = await api("/api/admin/users", "POST", { name: f.get("name"), email: f.get("email"), role: f.get("role"), password: f.get("password") });
        setMsg(r.ok ? { t: `Konto ${f.get("email")} utworzone. Przekaż hasło osobiście – po zalogowaniu można je zmienić w „Moje konto”.`, ok: true } : { t: r.message });
        if (r.ok) { form.reset(); router.refresh(); }
      }}>
        <h2>Dodaj osobę</h2>
        <div className="form-grid">
          <div><label htmlFor="nu-name">Imię i nazwisko</label><input id="nu-name" name="name" type="text" required minLength={2} /></div>
          <div><label htmlFor="nu-email">E-mail (login)</label><input id="nu-email" name="email" type="email" required /></div>
          <div><label htmlFor="nu-role">Rola</label><select id="nu-role" name="role" defaultValue="staff"><option value="staff">obsługa</option><option value="admin">administrator</option></select></div>
          <div><label htmlFor="nu-pw">Hasło startowe</label><input id="nu-pw" name="password" type="text" required minLength={12} autoComplete="off" placeholder="min. 12 znaków, litery i cyfry" /></div>
        </div>
        <button className="btn sm" style={{ marginTop: 14 }}>Utwórz konto</button>
      </form>
    </>
  );
}
