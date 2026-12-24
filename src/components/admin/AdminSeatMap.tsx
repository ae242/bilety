"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SEAT_STATES, STATE_COLOR, STATE_LABEL } from "@/lib/admin/states";
import { api } from "./api";

type Level = { id: string; name: string; stage: [number, number, number, number]; stageLabel?: string };
type Cat = { code: string; name: string; price_grosze: number; color: string };
type Seat = { id: number; level: string; section: string; row: string; num: number; x: number; y: number; cat: string; st: string; alloc: string | null; ref: string | null };
type Raw = [number, string, string, string, number, number, number, string, string, string | null, string | null];

export type MapAllocation = { id: string; kind: "group" | "partner" | "blocked"; status: "active" | "confirmed" | "released" };
export type PickedSeat = { id: number; label: string; cat: string; price: number };

type Props = {
  eventId: string; levels: Level[]; seatRadius: number; categories: Cat[];
  /** Bez przydziału: podgląd sali (kliknięcie otwiera zamówienie / przydział). Z przydziałem: zaznaczanie i akcje. */
  allocation?: MapAllocation;
  /** Tryb wyboru jednego wolnego miejsca (zamiana miejsca w zamówieniu). Miejsca zamówienia mają obwódkę. */
  pick?: { orderRef: string; onPick: (s: PickedSeat) => void };
  /** Tryb zaznaczania wielu wolnych miejsc (np. nowa rezerwacja 24 h) – zwraca listę zaznaczonych. */
  select?: (seats: PickedSeat[]) => void;
  /** Tryb przypisywania miejsc do kategorii cen (edytor kategorii). */
  assign?: boolean;
};

const zl = (g: number) => (g / 100).toLocaleString("pl-PL") + " zł";

export default function AdminSeatMap({ eventId, levels, seatRadius, categories, allocation, pick, select, assign }: Props) {
  const router = useRouter();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [names, setNames] = useState<Record<string, { name: string; kind: string }>>({});
  const [lvl, setLvl] = useState(levels[0].id);
  const [mode, setMode] = useState<"state" | "price">(assign ? "price" : "state");
  const [target, setTarget] = useState(categories[0]?.code ?? "");
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [hover, setHover] = useState("");
  const [zoom, setZoom] = useState(1);
  const [lasso, setLasso] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean; remove: boolean } | null>(null);
  const cats = useMemo(() => Object.fromEntries(categories.map((c) => [c.code, c])), [categories]);
  const confirmedGroup = allocation?.kind === "group" && allocation.status === "confirmed";
  const editable = (!!allocation && (allocation.status === "active" || confirmedGroup)) || !!select || !!assign;
  const [ask, setAsk] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/events/${eventId}/seats`, { cache: "no-store" });
    if (r.status === 401) { window.location.href = "/admin/login"; return; }
    if (!r.ok) return;
    const j = (await r.json()) as { seats: Raw[]; allocations: Record<string, { name: string; kind: string }> };
    setSeats(j.seats.map(([id, level, section, row, num, x, y, cat, st, alloc, ref]) => ({ id, level, section, row, num, x, y, cat, st, alloc, ref })));
    setNames(j.allocations);
  }, [eventId]);

  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  useEffect(() => { setZoom(1); }, [lvl]);

  // Na start pokaż poziom, na którym przydział ma najwięcej miejsc.
  const jumped = useRef(false);
  useEffect(() => {
    if (jumped.current || (!allocation && !pick) || !seats.length) return;
    jumped.current = true;
    const per: Record<string, number> = {};
    for (const s of seats) if (allocation ? s.alloc === allocation.id : s.ref === pick!.orderRef) per[s.level] = (per[s.level] ?? 0) + 1;
    const best = Object.entries(per).sort((a, b) => b[1] - a[1])[0];
    if (best) setLvl(best[0]);
  }, [seats, allocation, pick]);

  const level = levels.find((l) => l.id === lvl)!;
  const list = useMemo(() => seats.filter((s) => s.level === lvl), [seats, lvl]);
  const view = useMemo(() => {
    const [sx, sy, sw, sh] = level.stage;
    if (!list.length) return `${sx - 40} ${sy - 40} ${sw + 80} ${sh + 400}`;
    const xs = list.map((s) => s.x).concat([sx, sx + sw]), ys = list.map((s) => s.y).concat([sy, sy + sh]);
    const x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 40, y0 = Math.min(...ys) - 30, y1 = Math.max(...ys) + 30;
    return `${x0} ${y0} ${x1 - x0} ${y1 - y0}`;
  }, [list, level]);

  const mine = (s: Seat) => (allocation ? s.alloc === allocation.id : !!pick && s.ref === pick.orderRef);
  const desc = (s: Seat) => {
    const c = cats[s.cat];
    const who = s.alloc && names[s.alloc] ? ` · ${names[s.alloc].name}` : "";
    return `${s.section} · rząd ${s.row} · miejsce ${s.num} · ${c?.name ?? s.cat} ${c ? zl(c.price_grosze) : ""} · ${STATE_LABEL[s.st] ?? s.st}${who}${s.ref ? ` · zam. ${s.ref}` : ""}`;
  };
  const fill = (s: Seat) => (mode === "price" ? (s.st === "a" || assign ? cats[s.cat]?.color : "var(--taken)") : STATE_COLOR[s.st]);
  const sold = (s: Seat) => ["s", "g", "ps", "r", "h"].includes(s.st);

  function svgPoint(cx: number, cy: number) {
    const ctm = svgRef.current?.getScreenCTM();
    if (!ctm) return null;
    const p = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y, k: ctm.a };
  }

  function nearest(cx: number, cy: number): Seat | null {
    const p = svgPoint(cx, cy);
    if (!p) return null;
    const reach = Math.max(seatRadius * 1.3, 10 / p.k);
    let best: Seat | null = null, bd = Infinity;
    for (const s of list) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd && d <= reach) { bd = d; best = s; } }
    return best;
  }

  function onDown(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, moved: false, remove: e.altKey };
    if (editable && e.pointerType === "mouse") svgRef.current?.setPointerCapture?.(e.pointerId);
  }
  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const s = nearest(e.clientX, e.clientY);
    setHover(s ? desc(s) : "");
    const d = drag.current;
    if (!d || !editable || e.pointerType !== "mouse") return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    d.moved = true;
    const a = svgPoint(d.x, d.y), b = svgPoint(e.clientX, e.clientY);
    if (a && b) setLasso({ x0: a.x, y0: a.y, x1: b.x, y1: b.y });
  }
  function onUp(e: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved && lasso) {
      const [x0, x1] = [Math.min(lasso.x0, lasso.x1), Math.max(lasso.x0, lasso.x1)], [y0, y1] = [Math.min(lasso.y0, lasso.y1), Math.max(lasso.y0, lasso.y1)];
      const inside = list.filter((s) => s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1 && (!select || s.st === "a")).map((s) => s.id);
      setSel((cur) => { const n = new Set(cur); for (const id of inside) { if (d.remove) n.delete(id); else n.add(id); } return n; });
      setLasso(null);
      return;
    }
    const s = nearest(e.clientX, e.clientY);
    if (!s) return;
    if (pick) {
      if (s.st === "a") { const c = cats[s.cat]; pick.onPick({ id: s.id, label: `${s.section}, rząd ${s.row}, miejsce ${s.num}`, cat: c?.name ?? s.cat, price: c?.price_grosze ?? 0 }); }
      else setMsg({ t: "To miejsce jest zajęte. Wybierz wolne (zielone w widoku „Stan miejsc”)." });
      return;
    }
    if (select && s.st !== "a") { setMsg({ t: "To miejsce jest zajęte. Zaznaczyć można tylko wolne miejsca." }); return; }
    if (!editable) {
      if (s.alloc && names[s.alloc]) router.push(`/admin/przydzial/${s.alloc}`);
      else if (s.ref) router.push(`/admin/zamowienia?q=${s.ref}`);
      return;
    }
    setSel((cur) => { const n = new Set(cur); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); return n; });
  }

  const picked = seats.filter((s) => sel.has(s.id));
  const selectRef = useRef(select);
  selectRef.current = select;
  useEffect(() => {
    if (!selectRef.current) return;
    selectRef.current(seats.filter((s) => sel.has(s.id) && s.st === "a").map((s) => { const c = cats[s.cat]; return { id: s.id, label: `${s.section}, rząd ${s.row}, miejsce ${s.num}`, cat: c?.name ?? s.cat, price: c?.price_grosze ?? 0 }; }));
  }, [sel, seats, cats]);
  const canAdd = picked.filter((s) => s.st === "a");
  const canRelease = picked.filter((s) => mine(s) && (confirmedGroup ? s.st === "g" : s.st !== "ps"));
  const canSold = picked.filter((s) => mine(s) && s.st === "p");
  const canUnsold = picked.filter((s) => mine(s) && s.st === "ps");

  async function act(action: "add" | "release" | "sold" | "unsold", ids: number[], done: string) {
    if (!allocation || !ids.length) return;
    setBusy(true); setMsg(null);
    const r = await api(`/api/admin/allocations/${allocation.id}/seats`, "POST", { action, seatIds: ids });
    setBusy(false);
    setAsk(false);
    if (r.ok) { setMsg({ t: done.replace("{n}", String(ids.length)), ok: true }); setSel(new Set()); }
    else setMsg({ t: r.message });
    await load();
    router.refresh();
  }

  const levelCount = (id: string) => seats.filter((s) => s.level === id && (allocation ? mine(s) : s.st === "a")).length;
  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const s of seats) c[s.st] = (c[s.st] ?? 0) + 1; return c; }, [seats]);

  return (
    <section aria-label="Plan sali">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="tabs" role="tablist">
          {levels.map((l) => <button key={l.id} className="tab" role="tab" aria-selected={l.id === lvl} onClick={() => setLvl(l.id)}>{l.name}<small>{levelCount(l.id)} {allocation ? "w przydziale" : "wolnych"}</small></button>)}
        </div>
        <div className="seg" role="group" aria-label="Kolory">
          <button aria-pressed={mode === "state"} onClick={() => setMode("state")}>Stan miejsc</button>
          <button aria-pressed={mode === "price"} onClick={() => setMode("price")}>Kategorie cen</button>
        </div>
      </div>

      {select && (
        <div className="toolbar" aria-live="polite">
          <span className="grow" style={{ fontSize: 14 }}><b>Zaznaczone: {picked.filter((s) => s.st === "a").length}</b>{sel.size === 0 && <span className="muted"> · kliknij wolne miejsca albo przeciągnij myszą prostokąt (z Alt – odznacza)</span>}</span>
          {sel.size > 0 && <button type="button" className="btn sm ghost" onClick={() => setSel(new Set())}>Wyczyść</button>}
        </div>
      )}
      {assign && (
        <div className="toolbar" aria-live="polite">
          <span className="grow" style={{ fontSize: 14 }}><b>Zaznaczone: {sel.size}</b>{sel.size === 0 && <span className="muted"> · kliknij miejsca albo przeciągnij myszą prostokąt (z Alt – odznacza)</span>}</span>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>Kategoria
            <select value={target} onChange={(e) => setTarget(e.target.value)} style={{ minHeight: 36 }}>
              {categories.map((c) => <option key={c.code} value={c.code}>{c.name} · {zl(c.price_grosze)}</option>)}
            </select>
          </label>
          <button className="btn sm" disabled={busy || !sel.size || !target} onClick={async () => {
            setBusy(true); setMsg(null);
            const ids = [...sel];
            const r = await api(`/api/admin/events/${eventId}/categories`, "POST", { action: "assign", code: target, seatIds: ids });
            setBusy(false);
            if (r.ok) {
              const d = r.data as { changed: number; skipped: number };
              setMsg({ t: `Przypisano ${d.changed} miejsc do „${cats[target]?.name}”.${d.skipped ? ` ${d.skipped} pominięto (już w tej kategorii albo sprzedane / w zamówieniu – zachowują swoją cenę).` : ""}`, ok: true });
              setSel(new Set());
            } else setMsg({ t: r.message });
            await load(); router.refresh();
          }}>Przypisz zaznaczone ({sel.size})</button>
          {sel.size > 0 && <button className="btn sm ghost" onClick={() => setSel(new Set())}>Wyczyść</button>}
        </div>
      )}
      {editable && !select && !assign && (
        <div className="toolbar" aria-live="polite">
          <span className="grow" style={{ fontSize: 14 }}>
            <b>Zaznaczone: {sel.size}</b>
            {sel.size === 0 && <span className="muted"> · kliknij miejsca albo przeciągnij myszą prostokąt (z Alt – odznacza)</span>}
          </span>
          {confirmedGroup ? <>
            <button className="btn sm" disabled={busy || !canAdd.length} onClick={() => act("add", canAdd.map((s) => s.id), "Dodano {n} miejsc i wystawiono bilety. Wyślij bilety ponownie z zamówienia grupy.")}>Dodaj i wystaw bilety ({canAdd.length})</button>
            <button className="btn sm danger" disabled={busy || !canRelease.length} onClick={() => setAsk(true)}>Usuń z grupy ({canRelease.length})…</button>
          </> : <>
            <button className="btn sm" disabled={busy || !canAdd.length} onClick={() => act("add", canAdd.map((s) => s.id), "Dodano {n} miejsc. Zniknęły ze sprzedaży online.")}>Dodaj wolne ({canAdd.length})</button>
            <button className="btn sm ghost" disabled={busy || !canRelease.length} onClick={() => act("release", canRelease.map((s) => s.id), "{n} miejsc wróciło do sprzedaży online.")}>Zwróć do sprzedaży ({canRelease.length})</button>
          </>}
          {allocation?.kind === "partner" && <>
            <button className="btn sm ok2" disabled={busy || !canSold.length} onClick={() => act("sold", canSold.map((s) => s.id), "Oznaczono {n} miejsc jako sprzedane przez bileterię.")}>Sprzedane przez bileterię ({canSold.length})</button>
            <button className="btn sm ghost" disabled={busy || !canUnsold.length} onClick={() => act("unsold", canUnsold.map((s) => s.id), "Cofnięto oznaczenie {n} miejsc.")}>Cofnij sprzedaż ({canUnsold.length})</button>
          </>}
          {sel.size > 0 && <button className="btn sm ghost" onClick={() => setSel(new Set())}>Wyczyść</button>}
        </div>
      )}
      {confirmedGroup && ask && canRelease.length > 0 && (
        <div className="toolbar">
          <span className="grow" style={{ fontSize: 14 }}>Usunąć {canRelease.length} miejsc z grupy? Ich bilety zostaną unieważnione (kody QR przestaną działać), a miejsca wrócą do sprzedaży online. Cena zamówienia grupy zostanie przeliczona.</span>
          <button className="btn sm danger" disabled={busy} onClick={() => act("release", canRelease.map((s) => s.id), "Usunięto {n} miejsc z grupy, bilety unieważnione.")}>Tak, usuń</button>
          <button className="btn sm ghost" onClick={() => setAsk(false)}>Nie</button>
        </div>
      )}
      {msg && <div className={`msg${msg.ok ? " ok" : ""}`} role="status">{msg.t}</div>}

      <div className="mapwrap">
        <div className="zoom">
          <button aria-label="Pomniejsz" onClick={() => setZoom((z) => Math.max(1, z / 1.5))} disabled={zoom <= 1}>−</button>
          <button aria-label="Powiększ" onClick={() => setZoom((z) => Math.min(5, z * 1.5))} disabled={zoom >= 5}>+</button>
        </div>
        <div className="map amap">
          <svg ref={svgRef} viewBox={view} style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%`, cursor: editable ? "crosshair" : "pointer", userSelect: "none" }}
            role="img" aria-label={`Plan sali: ${level.name}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={() => setHover("")}>
            <rect x={level.stage[0]} y={level.stage[1]} width={level.stage[2]} height={level.stage[3]} rx={18} fill="none" style={{ stroke: "var(--stage)" }} strokeWidth={2} />
            <text x={level.stage[0] + level.stage[2] / 2} y={level.stage[1] + level.stage[3] / 2 + 6} textAnchor="middle" style={{ fill: "var(--stage-ink)" }} fontSize={18}>{level.stageLabel ?? "Scena"}</text>
            {list.map((s) => (
              <circle key={s.id} cx={s.x} cy={s.y} r={seatRadius} className={`seat${mine(s) ? " mine" : ""}${sel.has(s.id) ? " pick" : ""}`} style={{ fill: fill(s), cursor: "inherit", opacity: assign && mode === "price" && sold(s) ? 0.35 : undefined }} />
            ))}
            {lasso && <rect className="lasso" x={Math.min(lasso.x0, lasso.x1)} y={Math.min(lasso.y0, lasso.y1)} width={Math.abs(lasso.x1 - lasso.x0)} height={Math.abs(lasso.y1 - lasso.y0)} />}
          </svg>
        </div>
      </div>
      <p className="note hint">{hover || (pick ? "Kliknij wolne miejsce, na które chcesz przenieść bilet. Obwódka = miejsca tego zamówienia." : editable ? "Najedź na miejsce, aby zobaczyć szczegóły." : "Kliknij zajęte miejsce, aby otworzyć zamówienie albo przydział.")}</p>
      <div className="keys">
        {mode === "state"
          ? SEAT_STATES.map((s) => <span key={s.key}><i className="sw" style={{ background: s.color }} />{s.label}: {counts[s.key] ?? 0}</span>)
          : categories.map((c) => <span key={c.code}><i className="sw" style={{ background: c.color }} />{c.name} · {zl(c.price_grosze)}{assign ? ` · ${seats.filter((s) => s.cat === c.code).length} miejsc` : ""}</span>)}
        {assign && mode === "price" && <span className="muted">przygaszone = sprzedane lub w zamówieniu (kategoria się nie zmieni)</span>}
        {(allocation || pick) && <span><i className="sw" style={{ background: "transparent", outline: "2px solid var(--acc)" }} />obwódka = {pick ? "to zamówienie" : "ten przydział"}</span>}
      </div>
    </section>
  );
}
