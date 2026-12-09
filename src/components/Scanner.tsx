"use client";
import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

type Res = { result: string; section: string | null; row_label: string | null; number: number | null; used_at: string | null; reduced?: boolean };
const LABEL: Record<string, [string, string]> = {
  ok: ["WEJŚCIE OK", "#1f8a57"], used: ["BILET JUŻ UŻYTY", "#c8372d"], invalid: ["NIEPRAWIDŁOWY KOD", "#c8372d"],
  wrong_event: ["INNY KONCERT", "#b7791f"], void: ["BILET UNIEWAŻNIONY", "#c8372d"],
};

export default function Scanner({ loggedAs, events }: { loggedAs: string | null; events: { slug: string; label: string }[] }) {
  const [who, setWho] = useState(loggedAs);
  const [ev, setEv] = useState(events[0]?.slug ?? "");
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState("");
  const [cam, setCam] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef({ code: "", t: 0 });
  const busy = useRef(false);

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await fetch("/api/scanner/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: f.get("pin"), name: f.get("name") }) });
    if (r.ok) setWho(String(f.get("name"))); else setErr(r.status === 429 ? "Za dużo prób. Odczekaj 15 minut." : "Nieprawidłowy PIN.");
  }

  async function check(code: string) {
    if (busy.current) return;
    const now = Date.now();
    if (code === last.current.code && now - last.current.t < 3000) return;
    last.current = { code, t: now };
    busy.current = true;
    const r = await fetch("/api/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, eventSlug: ev }) });
    busy.current = false;
    if (r.status === 401) { setWho(null); return; }
    const j = await r.json();
    setRes(j);
    try { navigator.vibrate?.(j.result === "ok" ? 80 : [200, 80, 200]); } catch {}
  }

  useEffect(() => {
    if (!cam) return;
    let stream: MediaStream | null = null, raf = 0;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const v = video.current!; v.srcObject = stream; await v.play();
        const loop = () => {
          if (v.readyState >= 2) {
            canvas.width = v.videoWidth; canvas.height = v.videoHeight;
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const q = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
            if (q?.data) check(q.data.trim());
          }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch { setErr("Brak dostępu do aparatu. Zezwól na aparat w przeglądarce albo wpisz kod ręcznie."); setCam(false); }
    })();
    return () => { cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam, ev]);

  if (!who) return (
    <form className="card" onSubmit={login} style={{ marginTop: 16 }}>
      <label htmlFor="name">Twoje imię (do historii skanów)</label><input id="name" name="name" type="text" required />
      <label htmlFor="pin">PIN obsługi</label><input id="pin" name="pin" type="password" inputMode="numeric" required />
      {err && <div className="msg">{err}</div>}
      <button className="btn block" style={{ marginTop: 14 }}>Zaloguj</button>
    </form>
  );

  const [label, color] = res ? LABEL[res.result] ?? ["?", "#555"] : ["Gotowy do skanowania", "#3a3a40"];
  return (
    <div style={{ marginTop: 16 }}>
      <label htmlFor="ev">Koncert</label>
      <select id="ev" value={ev} onChange={(e) => { setEv(e.target.value); setRes(null); }}>{events.map((e) => <option key={e.slug} value={e.slug}>{e.label}</option>)}</select>
      <div style={{ background: color, color: "#fff", borderRadius: 14, padding: "22px 18px", margin: "14px 0", textAlign: "center" }} aria-live="assertive">
        <div className="disp" style={{ fontSize: 34 }}>{label}</div>
        {res?.section && <div style={{ fontSize: 18 }}>{res.section === "Wejściówka" ? "Bilet nienumerowany" : `${res.section}, rząd ${res.row_label}, miejsce ${res.number}`}</div>}
        {res?.reduced && <div style={{ fontSize: 22, fontWeight: 800, background: "#f0b429", color: "#111", padding: "6px 14px", borderRadius: 8, margin: "8px 0" }}>BILET ULGOWY – sprawdź legitymację</div>}
        {res?.result === "used" && res.used_at && <div>Wejście o {new Date(res.used_at).toLocaleTimeString("pl-PL", { timeZone: "Europe/Warsaw" })}</div>}
      </div>
      {cam ? <video ref={video} playsInline muted style={{ width: "100%", borderRadius: 14, background: "#000" }} /> : null}
      <button className="btn block" onClick={() => { setErr(""); setCam((c) => !c); }}>{cam ? "Wyłącz aparat" : "Włącz aparat i skanuj"}</button>
      <form onSubmit={(e) => { e.preventDefault(); const c = new FormData(e.currentTarget).get("code"); if (c) check(String(c).trim()); }} style={{ marginTop: 14 }}>
        <label htmlFor="code">Albo wpisz kod z biletu</label>
        <div style={{ display: "flex", gap: 8 }}><input id="code" name="code" type="text" autoComplete="off" /><button className="btn">Sprawdź</button></div>
      </form>
      {err && <div className="msg">{err}</div>}
      <p className="note">Zalogowano jako {who}.</p>
    </div>
  );
}
