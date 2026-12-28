"use client";
import HallDecor, { hallView, type HallLevel } from "@/components/HallDecor";
import CheckoutConsents from "./CheckoutConsents";
import { COLLECTOR_FEE_GROSZE } from "@/lib/collector";
import DeliveryFields, { deliveryFromForm, type ShipOption } from "./DeliveryFields";
import InvoiceFields, { invoiceFromForm } from "@/components/InvoiceFields";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { abVariant, activeTheme, track } from "./track";
import { dl } from "./Analytics";

type Level = HallLevel;
type Cat = { code: string; name: string; description: string | null; price_grosze: number; color: string; reduced_price_grosze?: number | null };
type Seat = { id: number; level: string; section: string; row: string; num: number; x: number; y: number; cat: string; free: boolean };
type Props = { slug: string; title: string; maxPerOrder: number; levels: Level[]; seatRadius: number; categories: Cat[]; salesOpen: boolean; showPrices?: boolean; soonTitle?: string;
  /** bilety ulgowe włączone (ceny ulgowe w kategoriach) i kto ma prawo do ulgi */
  reducedEnabled?: boolean; reducedInfo?: string | null;
  /** bilet kolekcjonerski (wysyłka drukowanego biletu): sposoby i koszty dostawy z bazy; pusta lista = tylko e-bilety */
  shipping?: ShipOption[] };

const ERR: Record<string, string> = {
  SHIPPING_INVALID: "Sprawdź dane wysyłki: kod Paczkomatu (np. WRO01M) albo adres, oraz telefon (min. 9 cyfr).", COLLECTOR_UNAVAILABLE: "Bilety kolekcjonerskie nie są już dostępne na ten koncert – wybierz e-bilet.", SHIPPING_UNAVAILABLE: "Ten sposób dostawy jest chwilowo niedostępny.",
  SEATS_UNAVAILABLE: "Część wybranych miejsc właśnie ktoś zarezerwował. Plan sali jest odświeżony, wybierz inne.",
  SALES_CLOSED: "Sprzedaż na ten koncert jest zamknięta.",
  BAD_SEAT_COUNT: "Wybierz od 1 do 10 miejsc.",
  HOLD_EXPIRED: "Czas rezerwacji minął. Wybierz miejsca ponownie.",
  HOLD_LOCKED: "To zamówienie jest już w trakcie płatności.",
  PAYMENT_ERROR: "Nie udało się uruchomić płatności. Spróbuj ponownie za chwilę.",
  INVALID_INPUT: "Sprawdź dane w formularzu.",
  REDUCED_UNAVAILABLE: "Bilety ulgowe nie są już dostępne w tej kategorii. Zmień rodzaj biletu.",
};
const zl = (g: number) => (g / 100).toLocaleString("pl-PL") + " zł";

/** Lupa: miejsce pod kursorem delikatnie się powiększa (tylko mysz; bez animacji przy „ogranicz ruch”).
 *  Własny stan – ruch kursora nie przerysowuje całego planu, tylko jedną kopię miejsca nad nim. */
function Lens({ svg, seats, r, color, taken, selected }: { svg: React.RefObject<SVGSVGElement | null>; seats: Seat[]; r: number; color: (s: Seat) => string | undefined; taken: (s: Seat) => boolean; selected: (s: Seat) => boolean }) {
  const [pt, setPt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const el = svg.current;
    if (!el || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last: PointerEvent | null = null;
    const tick = () => {
      raf = 0;
      const ctm = el.getScreenCTM();
      if (!last || !ctm) return;
      const q = new DOMPoint(last.clientX, last.clientY).matrixTransform(ctm.inverse());
      setPt({ x: q.x, y: q.y });
    };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; last = e; if (!raf) raf = requestAnimationFrame(tick); };
    const leave = () => { last = null; setPt(null); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); };
  }, [svg]);
  if (!pt) return null;
  // tylko miejsce pod kursorem (najbliższe w promieniu miejsca)
  let hit: Seat | null = null, bd = r * 1.25;
  for (const s of seats) { const d = Math.hypot(s.x - pt.x, s.y - pt.y); if (d < bd) { bd = d; hit = s; } }
  if (!hit) return null;
  return (
    <g className="lens" aria-hidden="true" pointerEvents="none">
      <circle key={hit.id} cx={hit.x} cy={hit.y} r={r * 1.7} fill={color(hit)} className={`seat${taken(hit) ? " taken" : ""}${selected(hit) ? " sel" : ""}`} />
    </g>
  );
}

export default function SeatPicker(p: Props) {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [lvl, setLvl] = useState(p.levels[0].id);
  const [sel, setSel] = useState<number[]>([]);
  const [redSeats, setRedSeats] = useState<number[]>([]); // miejsca kupowane jako ulgowe
  const [hold, setHold] = useState<{ id: string; exp: number } | null>(null);
  const [step, setStep] = useState<"select" | "form" | "pay">("select");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [now, setNow] = useState(() => Date.now());
  const [hover, setHover] = useState("");
  const [touch, setTouch] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  // Punkt, który ma zostać pod palcem/kursorem po zmianie przybliżenia.
  const anchor = useRef<{ fx: number; fy: number; ox: number; oy: number } | null>(null);
  const pinch = useRef<{ d: number; z: number } | null>(null);
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const MAX_ZOOM = 6;
  const holdKey = `hold:${p.slug}`;
  const cats = useMemo(() => Object.fromEntries(p.categories.map((c) => [c.code, c])), [p.categories]);
  const byId = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);

  const load = useCallback(async () => {
    const r = await fetch(`/api/events/${p.slug}/seats`, { cache: "no-store" });
    if (!r.ok) return;
    const j = (await r.json()) as { seats: [number, string, string, string, number, number, number, string, number][] };
    setSeats(j.seats.map(([id, level, section, row, num, x, y, cat, free]) => ({ id, level, section, row, num, x, y, cat, free: !!free })));
  }, [p.slug]);
  // odświeżanie: tylko lista zajętych miejsc (kilkaset bajtów zamiast całego planu)
  const refresh = useCallback(async () => {
    const r = await fetch(`/api/events/${p.slug}/seats?view=taken`);
    if (!r.ok) return;
    const taken = new Set(((await r.json()) as { taken: number[] }).taken);
    setSeats((ss) => (ss.length ? ss.map((s) => (s.free === !taken.has(s.id) ? s : { ...s, free: !taken.has(s.id) })) : ss));
  }, [p.slug]);

  useEffect(() => {
    load();
    try {
      const s = JSON.parse(sessionStorage.getItem(holdKey) ?? "null");
      if (s && s.exp > Date.now()) { setHold({ id: s.id, exp: s.exp }); setSel(s.seats); setStep("form"); }
    } catch {}
    // gdy sprzedaż zamknięta – bez odświeżania; gdy otwarta – co 20 s i tylko przy widocznej karcie
    if (!p.salesOpen) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 20000);
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [load, refresh, holdKey, p.salesOpen]);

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
    if (!p.salesOpen) { setMsg(`${p.soonTitle ?? "Sprzedaż biletów ruszy wkrótce"} – wtedy wybierzesz tu miejsca.`); return; }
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
    track("hold");
    dl("add_to_cart", { ecommerce: { currency: "PLN", value: total / 100, items: chosen.map((s) => ({ item_id: `${p.slug}-${s.id}`, item_name: p.title, item_category: cats[s.cat]?.name, item_variant: `${s.section} ${s.row}/${s.num}`, price: (cats[s.cat]?.price_grosze ?? 0) / 100, quantity: 1 })) } });
    try { sessionStorage.setItem(holdKey, JSON.stringify({ ...h, seats: sel })); } catch {}
  }

  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!hold) return;
    const f = new FormData(e.currentTarget);
    setBusy(true); setMsg("");
    dl("begin_checkout", { ecommerce: { currency: "PLN", value: total / 100, items: chosen.map((s) => ({ item_id: `${p.slug}-${s.id}`, item_name: p.title, item_category: cats[s.cat]?.name, price: (cats[s.cat]?.price_grosze ?? 0) / 100, quantity: 1 })) } });
    const r = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delivery: p.shipping?.length ? deliveryFromForm(f) : undefined, holdId: hold.id, fullName: f.get("name"), email: f.get("email"), phone: f.get("phone") || undefined, invoice: invoiceFromForm(f), terms: f.get("terms") === "on", marketing: f.get("marketing") === "on", abVariant: abVariant(), theme: activeTheme(), reducedSeatIds: redSeats.filter((id) => sel.includes(id)) }),
    });
    const j = await r.json();
    if (!r.ok) { setBusy(false); setMsg(ERR[j.error] ?? "Coś poszło nie tak."); if (j.error === "HOLD_EXPIRED") { setHold(null); setStep("select"); load(); } return; }
    setStep("pay");
    try { sessionStorage.removeItem(holdKey); } catch {}
    window.location.href = j.checkoutUrl;
  }

  const level = p.levels.find((l) => l.id === lvl)!;
  const list = seats.filter((s) => s.level === lvl);
  const view = useMemo(() => hallView(level, list), [list, level]);
  /** Linie pomocnicze: rzędy (linia przez miejsca + numer rzędu z obu stron) i obrysy sektorów. */
  const guides = useMemo(() => {
    const r = p.seatRadius;
    const rows = new Map<string, Seat[]>(), secs = new Map<string, Seat[]>();
    for (const x of list) {
      const k = `${x.section}|${x.row}`;
      (rows.get(k) ?? rows.set(k, []).get(k)!).push(x);
      (secs.get(x.section) ?? secs.set(x.section, []).get(x.section)!).push(x);
    }
    const rowLines = [...rows.entries()].map(([k, ss]) => {
      const o = [...ss].sort((a, b) => a.x - b.x || a.num - b.num);
      return { k, row: o[0].row, pts: o.map((x) => `${x.x},${x.y}`).join(" "), first: o[0], last: o[o.length - 1] };
    });
    const sections = [...secs.entries()].map(([name, ss]) => {
      // podpis nad środkiem sektora: najwyższe miejsce w środkowej części (łuki mają końce wyżej niż środek)
      const xs = ss.map((x) => x.x), x0 = Math.min(...xs), x1 = Math.max(...xs), cx = (x0 + x1) / 2;
      const mid = ss.filter((x) => Math.abs(x.x - cx) <= (x1 - x0) * 0.2 + r * 2);
      const top = Math.min(...(mid.length ? mid : ss).map((x) => x.y));
      return { name, rows: rowLines.filter((l) => l.k.startsWith(`${name}|`)).map((l) => l.pts), lx: cx, ly: top - r * 3.4 };
    });
    return { rowLines, sections, fs: Math.max(7, r * 1.25) };
  }, [list, p.seatRadius]);
  const chosen = sel.map((id) => byId.get(id)).filter(Boolean) as Seat[];
  const redPrice = (s: Seat) => (p.reducedEnabled ? cats[s.cat]?.reduced_price_grosze ?? null : null);
  const isRed = (s: Seat) => redSeats.includes(s.id) && redPrice(s) != null;
  const seatPrice = (s: Seat) => (isRed(s) ? redPrice(s)! : cats[s.cat].price_grosze);
  const total = chosen.reduce((t, s) => t + seatPrice(s), 0);
  const [ship, setShip] = useState(0);
  const [shipMethod, setShipMethod] = useState("email");
  const fee = shipMethod !== "email" ? COLLECTOR_FEE_GROSZE * chosen.length : 0;
  const left = hold ? Math.max(0, Math.round((hold.exp - now) / 1000)) : 0;
  const prices = p.showPrices !== false;
  const desc = (s: Seat) => `${s.section} · rząd ${s.row} · miejsce ${s.num} · ${cats[s.cat]?.name}${prices ? ` · ${zl(cats[s.cat]?.price_grosze ?? 0)}` : ""}`;

  useEffect(() => { setTouch(matchMedia("(pointer: coarse)").matches); }, []);
  useEffect(() => {
    dl("view_item", { ecommerce: { currency: "PLN", value: Math.min(...p.categories.map((c) => c.price_grosze)) / 100, items: p.categories.map((c) => ({ item_id: `${p.slug}-${c.code}`, item_name: p.title, item_category: c.name, price: c.price_grosze / 100 })) } });
  }, [p.slug, p.title, p.categories]);
  // Po zmianie poziomu sali wracamy do widoku całości.
  useEffect(() => { setZoom(1); mapRef.current?.scrollTo(0, 0); }, [lvl]);

  /** Zmienia przybliżenie tak, żeby punkt (clientX, clientY) został w tym samym miejscu ekranu. */
  const zoomAt = useCallback((z: number, cx?: number, cy?: number) => {
    const m = mapRef.current;
    const nz = Math.min(MAX_ZOOM, Math.max(1, z));
    if (!m || nz === zoomRef.current) return;
    const r = m.getBoundingClientRect();
    const ox = (cx ?? r.left + r.width / 2) - r.left, oy = (cy ?? r.top + r.height / 2) - r.top;
    anchor.current = { fx: (m.scrollLeft + ox) / m.scrollWidth, fy: (m.scrollTop + oy) / m.scrollHeight, ox, oy };
    setZoom(nz);
  }, []);

  useLayoutEffect(() => {
    const m = mapRef.current, a = anchor.current;
    if (!m || !a) return;
    m.scrollLeft = a.fx * m.scrollWidth - a.ox;
    m.scrollTop = a.fy * m.scrollHeight - a.oy;
    anchor.current = null;
  }, [zoom]);

  // Szczypanie dwoma palcami przybliża tylko plan, nie całą stronę.
  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const start = (e: TouchEvent) => { if (e.touches.length === 2) pinch.current = { d: dist(e.touches), z: zoomRef.current }; };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinch.current) return;
      e.preventDefault();
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      zoomAt(pinch.current.z * (dist(e.touches) / pinch.current.d), cx, cy);
    };
    const end = (e: TouchEvent) => { if (e.touches.length < 2) pinch.current = null; };
    m.addEventListener("touchstart", start, { passive: true });
    m.addEventListener("touchmove", move, { passive: false });
    m.addEventListener("touchend", end);
    m.addEventListener("touchcancel", end);
    return () => { m.removeEventListener("touchstart", start); m.removeEventListener("touchmove", move); m.removeEventListener("touchend", end); m.removeEventListener("touchcancel", end); };
  }, [zoomAt]);

  /** Kliknięcie w plan: na telefonie najpierw przybliża, potem wybiera najbliższe miejsce w promieniu palca. */
  function onMapClick(e: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current, ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const pxPerUnit = ctm.a;
    if (touch && p.seatRadius * 2 * pxPerUnit < 9 && zoom < MAX_ZOOM) {
      zoomAt(Math.max(zoom * 2.5, 3), e.clientX, e.clientY);
      return;
    }
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const reach = (touch ? 22 : 8) / pxPerUnit;
    let best: Seat | null = null, bd = Infinity;
    for (const s of list) {
      const d = Math.hypot(s.x - pt.x, s.y - pt.y);
      if (d < bd && d <= Math.max(reach, p.seatRadius * 1.2)) { bd = d; best = s; }
    }
    if (best) { toggle(best.id); setHover(desc(best) + (isFree(best) ? "" : " · zajęte")); }
  }

  function next() {
    reserve().then(() => asideRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  const nTickets = (n: number) => `${n} ${n === 1 ? "bilet" : [2, 3, 4].includes(n % 10) && (n < 10 || n > 20) ? "bilety" : "biletów"}`;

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
        <div className="map-head">
          <b>Wybierz miejsca</b>
          <span>{level.name} · {list.filter(isFree).length} wolnych z {list.length}{chosen.length ? ` · wybrane: ${chosen.length}` : ""}</span>
        </div>
        <div className="mapwrap">
          <div className="zoom">
            <button aria-label="Pomniejsz" onClick={() => zoomAt(zoom / 1.6)} disabled={zoom <= 1}>−</button>
            <button aria-label="Powiększ" onClick={() => zoomAt(zoom * 1.6)} disabled={zoom >= MAX_ZOOM}>+</button>
            {zoom > 1 && <button aria-label="Pokaż całą salę" className="fit" onClick={() => { setZoom(1); mapRef.current?.scrollTo(0, 0); }}>Cała sala</button>}
          </div>
        <div className="map" ref={mapRef}>
          <svg ref={svgRef} viewBox={view} style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }} role="img" aria-label={`Plan sali: ${level.name}`} onClick={onMapClick}>
            <HallDecor level={level} />
            <g className="guides" aria-hidden="true">
              {/* obrys sektora = brzeg sumy pasów wzdłuż rzędów: gruby pas w kolorze linii, na nim o włos węższy w kolorze tła */}
              {guides.sections.map((g) => <g key={g.name}>
                {g.rows.map((pts, i) => <polyline key={`o${i}`} points={pts} className="sec-band-out" strokeWidth={p.seatRadius * 4.8 + Math.max(0.6, p.seatRadius * 0.22)} />)}
                {g.rows.map((pts, i) => <polyline key={`i${i}`} points={pts} className="sec-band-in" strokeWidth={p.seatRadius * 4.8} />)}
              </g>)}
              {/* gdy rysunek sali ma własne podpisy (np. NFM), nie dublujemy ich nazwami sektorów */}
              {!level.labels?.length && guides.sections.map((g) => <text key={`l${g.name}`} x={g.lx} y={g.ly} textAnchor="middle" className="sec-label" fontSize={guides.fs * 1.15}>{g.name}</text>)}
              {guides.rowLines.map((g) => <g key={g.k}>
                <polyline points={g.pts} className="row-line" />
                <text x={g.first.x - p.seatRadius * 2.4} y={g.first.y} dy="0.35em" textAnchor="end" className="row-label" fontSize={guides.fs}>{g.row}</text>
                <text x={g.last.x + p.seatRadius * 2.4} y={g.last.y} dy="0.35em" textAnchor="start" className="row-label" fontSize={guides.fs}>{g.row}</text>
              </g>)}
            </g>
            {list.map((s) => {
              const taken = !isFree(s);
              const on = sel.includes(s.id);
              return (
                <circle key={s.id} cx={s.x} cy={s.y} r={p.seatRadius} fill={cats[s.cat]?.color}
                  className={`seat${taken ? " taken" : ""}${on ? " sel" : ""}`}
                  onMouseEnter={() => setHover(desc(s))}>
                  <title>{desc(s) + (taken ? " · zajęte" : "")}</title>
                </circle>
              );
            })}
            <Lens svg={svgRef} seats={list} r={p.seatRadius} color={(x) => cats[x.cat]?.color} taken={(x) => !isFree(x)} selected={(x) => sel.includes(x.id)} />
            <g aria-hidden="true" pointerEvents="none">
              {chosen.filter((s) => s.level === lvl).map((s) => <circle key={s.id} cx={s.x} cy={s.y} r={p.seatRadius + 3.2} className="sel-ring" />)}
            </g>
          </svg>
        </div>
        </div>
        <p className="note hint">{hover || (touch ? "Dotknij plan, żeby przybliżyć, potem dotknij wolne miejsce. Możesz też rozsunąć dwa palce." : (prices ? "Najedź na miejsce, aby zobaczyć rząd, numer i cenę." : "Najedź na miejsce, aby zobaczyć rząd i numer."))}</p>
        <div className="legend">
          {p.categories.map((c) => <span key={c.code}><i className="dot" style={{ background: c.color }} />{c.name}{prices ? ` · ${zl(c.price_grosze)}` : ""}</span>)}
          <span><i className="dot" style={{ background: "var(--taken)" }} />zajęte</span>
        </div>
      </section>

      <aside className="card side" aria-live="polite" ref={asideRef}>
        <h2>{step === "select" ? "Twoje miejsca" : "Dane do biletów"}</h2>
        {hold && step !== "select" && <p className="note">Miejsca czekają na Ciebie jeszcze <span className="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span></p>}
        {msg && <div className="msg">{msg}</div>}
        {!p.salesOpen ? (
          <div className="soon-box">
            <p><b>{p.soonTitle ? `${p.soonTitle}.` : "Sprzedaż biletów ruszy wkrótce."}</b></p>
            <p>Już teraz możesz obejrzeć plan sali i strefy. {prices ? "" : "Ceny ogłosimy razem ze startem sprzedaży. "}Bilety będą dostępne wyłącznie online, na tej stronie, z wyborem miejsca.</p>
          </div>
        ) : <>
        {chosen.length ? (
          <ul className="cart">
            {chosen.map((s) => (
              <li key={s.id}><div><b>{s.section}</b><br />rząd {s.row}, miejsce {s.num}
                {redPrice(s) != null && (
                  <select className="tt" aria-label={`Rodzaj biletu: ${s.section}, rząd ${s.row}, miejsce ${s.num}`} value={isRed(s) ? "reduced" : "normal"} disabled={busy}
                    onChange={(e) => setRedSeats((r) => (e.target.value === "reduced" ? [...r.filter((x) => x !== s.id), s.id] : r.filter((x) => x !== s.id)))}>
                    <option value="normal">Normalny · {zl(cats[s.cat].price_grosze)}</option>
                    <option value="reduced">Ulgowy · {zl(redPrice(s)!)}</option>
                  </select>
                )}</div><span className="p">{zl(seatPrice(s))}</span>
                {step === "select" && <button aria-label="Usuń miejsce" onClick={() => toggle(s.id)}>×</button>}</li>
            ))}
          </ul>
        ) : <p className="muted" style={{ fontSize: 14 }}>{touch ? "Dotknij" : "Kliknij"} wolne miejsca na planie. Możesz wybrać do {p.maxPerOrder}.</p>}
        {p.reducedEnabled && chosen.some((s) => redPrice(s) != null) && <p className="note" style={{ margin: "4px 0 0" }}>Bilet ulgowy{p.reducedInfo ? `: ${p.reducedInfo}` : ""}. Przy wejściu okaż dokument uprawniający do ulgi.</p>}
        <div className="total"><span>{nTickets(chosen.length)}</span><span className="big">{zl(total)}</span></div>

        {step === "select" && <button className="btn block" disabled={!chosen.length || busy || !p.salesOpen} onClick={reserve}>{busy ? "Rezerwuję…" : "Rezerwuję i przechodzę dalej"}</button>}
        </>}

        {step !== "select" && (
          <form onSubmit={pay}>
            <label htmlFor="name">Imię i nazwisko</label><input id="name" name="name" type="text" required minLength={3} autoComplete="name" />
            <label htmlFor="email">E-mail na bilety</label><input id="email" name="email" type="email" required autoComplete="email" />
            <label htmlFor="phone">{shipMethod === "email" ? "Telefon (opcjonalnie)" : "Telefon (do kuriera lub SMS z Paczkomatu)"}</label><input id="phone" name="phone" type="tel" autoComplete="tel" required={shipMethod !== "email"} minLength={shipMethod !== "email" ? 9 : undefined} />
            {p.shipping && p.shipping.length > 0 && <DeliveryFields options={p.shipping} allowEmail onMethod={(c, pr) => { setShipMethod(c); setShip(pr); }} />}
            {shipMethod !== "email" && <div className="total"><span>Bilety {zl(total)} + opłata kolekcjonerska {zl(fee)} + dostawa {zl(ship)}</span><span className="big">{zl(total + fee + ship)}</span></div>}
            <InvoiceFields />
            <CheckoutConsents />
            <button className="btn block" disabled={busy}>{busy ? "Przechodzę do płatności…" : `Kupuję i płacę ${zl(total + fee + ship)}`}</button>
            <p className="note">BLIK, przelew, karta, Apple Pay lub Google Pay na bezpiecznej stronie operatora płatności.</p>
            <button type="button" className="btn ghost block" style={{ marginTop: 8 }} onClick={() => { setStep("select"); setMsg(""); }} disabled={busy}>Zmień miejsca</button>
          </form>
        )}
      </aside>

      {step === "select" && chosen.length > 0 && (
        <div className="mbar" role="region" aria-label="Podsumowanie wyboru">
          <div><b>{nTickets(chosen.length)}</b><span>{zl(total)}</span></div>
          <button className="btn" disabled={busy || !p.salesOpen} onClick={next}>{busy ? "Rezerwuję…" : "Dalej"}</button>
        </div>
      )}
    </div>
  );
}
