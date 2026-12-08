"use client";
import { useCallback, useEffect, useMemo, useState } from "react";

type Level = { id: string; name: string; stage: [number, number, number, number]; stageLabel?: string };
type Cat = { code: string; name: string; description: string | null; price_grosze: number; color: string };
type Seat = { id: number; level: string; section: string; row: string; num: number; x: number; y: number; cat: string; free: boolean };
type Props = { slug: string; title: string; maxPerOrder: number; levels: Level[]; seatRadius: number; categories: Cat[]; salesOpen: boolean };

const ERR: Record<string, string> = {
  SEATS_UNAVAILABLE: "Część wybranych miejsc właśnie ktoś zarezerwował. Plan sali jest odświeżony, wybierz inne.",
  SALES_CLOSED: "Sprzedaż na ten koncert jest zamknięta.",
  BAD_SEAT_COUNT: "Wybierz od 1 do 10 miejsc.",
  HOLD_EXPIRED: "Czas rezerwacji minął. Wybierz miejsca ponownie.",
  HOLD_LOCKED: "To zamówienie jest już w trakcie płatności.",
  PAYMENT_ERROR: "Nie udało się uruchomić płatności. Spróbuj ponownie za chwilę.",
  INVALID_INPUT: "Sprawdź dane w formularzu.",
};
const zl = (g: number) => (g / 100).toLocaleString("pl-PL") + " zł";

export default function SeatPicker(p: Props) {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [lvl, setLvl] = useState(p.levels[0].id);
  const [sel, setSel] = useState<number[]>([]);
  const [hold, setHold] = useState<{ id: string; exp: number } | null>(null);
  const [step, setStep] = useState<"select" | "form" | "pay">("select");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [now, setNow] = useState(() => Date.now());
  const [hover, setHover] = useState("");
  const holdKey = `hold:${p.slug}`;
  const cats = useMemo(() => Object.fromEntries(p.categories.map((c) => [c.code, c])), [p.categories]);
  const byId = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);

  const load = useCallback(async () => {
    const r = await fetch(`/api/events/${p.slug}/seats`, { cache: "no-store" });
    if (!r.ok) return;
    const j = (await r.json()) as { seats: [number, string, string, string, number, number, number, string, number][] };
    setSeats(j.seats.map(([id, level, section, row, num, x, y, cat, free]) => ({ id, level, section, row, num, x, y, cat, free: !!free })));
  }, [p.slug]);

  useEffect(() => {
    load();
    try {
      const s = JSON.parse(sessionStorage.getItem(holdKey) ?? "null");
      if (s && s.exp > Date.now()) { setHold({ id: s.id, exp: s.exp }); setSel(s.seats); setStep("form"); }
    } catch {}
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load, holdKey]);

  useEffect(() => {
    if (!hold) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [hold]);

  useEffect(() => {
    if (hold && now > hold.exp) {
      setHold(null); setStep("select"); setSel([]); setMsg(ERR.HOLD_EXPIRED);
      try { sessionStorage.removeItem(holdKey); } catch {}
      load();
    }
  }, [now, hold, holdKey, load]);

  const isFree = (s: Seat) => s.free || (hold != null && sel.includes(s.id));

  function toggle(id: number) {
    const s = byId.get(id);
    if (!s || step !== "select" || !isFree(s)) return;
    setMsg("");
    setSel((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= p.maxPerOrder ? (setMsg(`Możesz wybrać maksymalnie ${p.maxPerOrder} miejsc.`), cur) : [...cur, id]);
  }

  async function reserve() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/holds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: p.slug, seatIds: sel, holdId: hold?.id ?? null }) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) {
      setMsg(ERR[j.error] ?? "Coś poszło nie tak. Spróbuj ponownie.");
      if (j.error === "SEATS_UNAVAILABLE") await load();
      return;
    }
    const h = { id: j.holdId as string, exp: new Date(j.expiresAt).getTime() };
    setHold(h); setStep("form");
    try { sessionStorage.setItem(holdKey, JSON.stringify({ ...h, seats: sel })); } catch {}
  }

  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!hold) return;
    const f = new FormData(e.currentTarget);
    setBusy(true); setMsg("");
    const r = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ holdId: hold.id, fullName: f.get("name"), email: f.get("email"), phone: f.get("phone") || undefined, terms: f.get("terms") === "on", marketing: f.get("marketing") === "on" }),
    });
    const j = await r.json();
    if (!r.ok) { setBusy(false); setMsg(ERR[j.error] ?? "Coś poszło nie tak."); if (j.error === "HOLD_EXPIRED") { setHold(null); setStep("select"); load(); } return; }
    setStep("pay");
    try { sessionStorage.removeItem(holdKey); } catch {}
    window.location.href = j.checkoutUrl;
  }

  const level = p.levels.find((l) => l.id === lvl)!;
  const list = seats.filter((s) => s.level === lvl);
  const view = useMemo(() => {
    const [sx, sy, sw, sh] = level.stage;
    if (!list.length) return `${sx - 40} ${sy - 40} ${sw + 80} ${sh + 400}`;
    const xs = list.map((s) => s.x).concat([sx, sx + sw]), ys = list.map((s) => s.y).concat([sy, sy + sh]);
    const x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 40, y0 = Math.min(...ys) - 30, y1 = Math.max(...ys) + 30;
    return `${x0} ${y0} ${x1 - x0} ${y1 - y0}`;
  }, [list, level]);
  const chosen = sel.map((id) => byId.get(id)).filter(Boolean) as Seat[];
  const total = chosen.reduce((t, s) => t + cats[s.cat].price_grosze, 0);
  const left = hold ? Math.max(0, Math.round((hold.exp - now) / 1000)) : 0;
  const desc = (s: Seat) => `${s.section} · rząd ${s.row} · miejsce ${s.num} · ${cats[s.cat]?.name} · ${zl(cats[s.cat]?.price_grosze ?? 0)}`;

  return (
    <div className="buy">
      <section aria-label="Plan sali">
        {p.levels.length > 1 && (
          <div className="tabs" role="tablist">
            {p.levels.map((l) => {
              const free = seats.filter((s) => s.level === l.id && s.free).length;
              return <button key={l.id} className="tab" role="tab" aria-selected={l.id === lvl} onClick={() => setLvl(l.id)}>{l.name}<small>{free} wolnych</small></button>;
            })}
          </div>
        )}
        <div className="map">
          <div className="zoom"><button aria-label="Pomniejsz" onClick={() => setZoom((z) => Math.max(1, z - 0.5))}>−</button><button aria-label="Powiększ" onClick={() => setZoom((z) => Math.min(4, z + 0.5))}>+</button></div>
          <svg viewBox={view} style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }} role="img" aria-label={`Plan sali: ${level.name}`}>
            <rect x={level.stage[0]} y={level.stage[1]} width={level.stage[2]} height={level.stage[3]} rx={18} fill="none" style={{ stroke: "var(--stage)" }} strokeWidth={2} />
            <text x={level.stage[0] + level.stage[2] / 2} y={level.stage[1] + level.stage[3] / 2 + 6} textAnchor="middle" style={{ fill: "var(--stage-ink)" }} fontSize={18}>{level.stageLabel ?? "Scena"}</text>
            {list.map((s) => {
              const taken = !isFree(s);
              const on = sel.includes(s.id);
              return (
                <circle key={s.id} cx={s.x} cy={s.y} r={p.seatRadius} fill={cats[s.cat]?.color}
                  className={`seat${taken ? " taken" : ""}${on ? " sel" : ""}`}
                  onClick={() => toggle(s.id)} onMouseEnter={() => setHover(desc(s))}>
                  <title>{desc(s) + (taken ? " · zajęte" : "")}</title>
                </circle>
              );
            })}
          </svg>
        </div>
        <p className="note" style={{ minHeight: 22, marginTop: 8 }}>{hover || "Najedź na miejsce, aby zobaczyć rząd, numer i cenę."}</p>
        <div className="legend">
          {p.categories.map((c) => <span key={c.code}><i className="dot" style={{ background: c.color }} />{c.name} · {zl(c.price_grosze)}</span>)}
          <span><i className="dot" style={{ background: "var(--taken)" }} />zajęte</span>
        </div>
      </section>

      <aside className="card side" aria-live="polite">
        <h2>{step === "select" ? "Twoje miejsca" : "Dane do biletów"}</h2>
        {hold && step !== "select" && <p className="note">Miejsca czekają na Ciebie jeszcze <span className="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span></p>}
        {msg && <div className="msg">{msg}</div>}
        {!p.salesOpen && <div className="msg">Sprzedaż jeszcze się nie rozpoczęła.</div>}
        {chosen.length ? (
          <ul className="cart">
            {chosen.map((s) => (
              <li key={s.id}><div><b>{s.section}</b><br />rząd {s.row}, miejsce {s.num}</div><span className="p">{zl(cats[s.cat].price_grosze)}</span>
                {step === "select" && <button aria-label="Usuń miejsce" onClick={() => toggle(s.id)}>×</button>}</li>
            ))}
          </ul>
        ) : <p className="muted" style={{ fontSize: 14 }}>Kliknij wolne miejsca na planie. Możesz wybrać do {p.maxPerOrder}.</p>}
        <div className="total"><span>{chosen.length} {chosen.length === 1 ? "bilet" : [2, 3, 4].includes(chosen.length % 10) && (chosen.length < 10 || chosen.length > 20) ? "bilety" : "biletów"}</span><span className="big">{zl(total)}</span></div>

        {step === "select" && <button className="btn block" disabled={!chosen.length || busy || !p.salesOpen} onClick={reserve}>{busy ? "Rezerwuję…" : "Rezerwuję i przechodzę dalej"}</button>}

        {step !== "select" && (
          <form onSubmit={pay}>
            <label htmlFor="name">Imię i nazwisko</label><input id="name" name="name" type="text" required minLength={3} autoComplete="name" />
            <label htmlFor="email">E-mail na bilety</label><input id="email" name="email" type="email" required autoComplete="email" />
            <label htmlFor="phone">Telefon (opcjonalnie)</label><input id="phone" name="phone" type="tel" autoComplete="tel" />
            <div className="check"><input id="terms" name="terms" type="checkbox" required /><label htmlFor="terms" style={{ margin: 0 }}>Akceptuję <a href="/regulamin" target="_blank">regulamin sprzedaży</a> i zapoznałem/am się z <a href="/polityka-prywatnosci" target="_blank">polityką prywatności</a>.</label></div>
            <div className="check"><input id="marketing" name="marketing" type="checkbox" /><label htmlFor="marketing" style={{ margin: 0 }}>Chcę dostawać informacje o kolejnych koncertach (opcjonalnie).</label></div>
            <button className="btn block" disabled={busy}>{busy ? "Przechodzę do płatności…" : `Płacę ${zl(total)}`}</button>
            <p className="note">BLIK, przelew, karta, Apple Pay lub Google Pay na bezpiecznej stronie operatora płatności.</p>
            <button type="button" className="btn ghost block" style={{ marginTop: 8 }} onClick={() => { setStep("select"); setMsg(""); }} disabled={busy}>Zmień miejsca</button>
          </form>
        )}
      </aside>
    </div>
  );
}
