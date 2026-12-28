"use client";
import { COLLECTOR_FEE_GROSZE } from "@/lib/collector";
import DeliveryFields, { deliveryFromForm, type ShipOption } from "./DeliveryFields";
import CheckoutConsents from "./CheckoutConsents";
import InvoiceFields, { invoiceFromForm } from "@/components/InvoiceFields";
import { useCallback, useEffect, useState } from "react";
import { abVariant, activeTheme, track } from "./track";
import { dl } from "./Analytics";

type Cat = { code: string; name: string; description: string | null; price_grosze: number; color: string };
type Props = { slug: string; title: string; maxPerOrder: number; category: Cat; salesOpen: boolean; salesEnded: boolean; showPrices: boolean; soonNote: string; doorNote?: string; soonTitle?: string;
  /** bilety ulgowe: cena i kto ma prawo do ulgi (brak = tylko normalne) */
  reduced?: { price: number; info: string | null };
  /** bilet kolekcjonerski z wysyłką (pusta lista = tylko e-bilety) */
  shipping?: ShipOption[] };

const ERR: Record<string, string> = {
  SEATS_UNAVAILABLE: "Nie ma już tylu wolnych biletów. Wybierz mniejszą liczbę.",
  SALES_CLOSED: "Sprzedaż online na ten koncert jest zamknięta.",
  BAD_SEAT_COUNT: "Wybierz od 1 do 10 biletów.",
  HOLD_EXPIRED: "Czas rezerwacji minął. Wybierz bilety ponownie.",
  HOLD_LOCKED: "To zamówienie jest już w trakcie płatności.",
  PAYMENT_ERROR: "Nie udało się uruchomić płatności. Spróbuj ponownie za chwilę.",
  INVALID_INPUT: "Sprawdź dane w formularzu.",
  REDUCED_UNAVAILABLE: "Bilety ulgowe nie są już dostępne. Zmień rodzaj biletów.",
  SHIPPING_INVALID: "Sprawdź dane wysyłki: kod Paczkomatu (np. WRO01M) albo adres, oraz telefon (min. 9 cyfr).", COLLECTOR_UNAVAILABLE: "Bilety kolekcjonerskie nie są już dostępne – wybierz e-bilet.", SHIPPING_UNAVAILABLE: "Ten sposób dostawy jest chwilowo niedostępny.",
};
const zl = (g: number) => (g / 100).toLocaleString("pl-PL") + " zł";
const nTickets = (n: number) => `${n} ${n === 1 ? "bilet" : [2, 3, 4].includes(n % 10) && (n < 10 || n > 20) ? "bilety" : "biletów"}`;

/** Zakup biletów nienumerowanych: wybór liczby, rezerwacja, dane, płatność. */
export default function GaPicker(p: Props) {
  const [qty, setQty] = useState(2);
  const [red, setRed] = useState(0); // ile z `qty` to bilety ulgowe
  const [free, setFree] = useState<number | null>(null);
  const [hold, setHold] = useState<{ id: string; exp: number; qty: number; red?: number; seatIds?: number[] } | null>(null);
  const [step, setStep] = useState<"select" | "form" | "pay">("select");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const holdKey = `hold:${p.slug}`;
  const price = p.category.price_grosze;
  const open = p.salesOpen && !p.salesEnded;

  const load = useCallback(async () => {
    const r = await fetch(`/api/events/${p.slug}/seats?view=count`);
    if (!r.ok) return;
    setFree(((await r.json()) as { free: number }).free);
  }, [p.slug]);

  useEffect(() => {
    load();
    try {
      const s = JSON.parse(sessionStorage.getItem(holdKey) ?? "null");
      if (s && s.exp > Date.now()) { setHold(s); setQty(s.qty); setRed(s.red ?? 0); setStep("form"); }
    } catch {}
    if (!open) return; // sprzedaż zamknięta – bez odświeżania
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 30000);
    return () => clearInterval(t);
  }, [load, holdKey, open]);

  useEffect(() => {
    dl("view_item", { ecommerce: { currency: "PLN", value: price / 100, items: [{ item_id: `${p.slug}-${p.category.code}`, item_name: p.title, item_category: p.category.name, price: price / 100 }] } });
  }, [p.slug, p.title, p.category, price]);

  useEffect(() => {
    if (!hold) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [hold]);
  useEffect(() => {
    if (hold && now > hold.exp) {
      setHold(null); setStep("select"); setMsg(ERR.HOLD_EXPIRED);
      try { sessionStorage.removeItem(holdKey); } catch {}
      load();
    }
  }, [now, hold, holdKey, load]);

  // w kroku danych własna rezerwacja liczy się jako dostępna (licznik wolnych jej nie obejmuje)
  const max = Math.max(1, Math.min(p.maxPerOrder, free == null ? p.maxPerOrder : free + (step === "form" && hold ? hold.qty : 0)));
  const rp = p.reduced?.price;
  useEffect(() => {
    if (step !== "select" || qty <= max) return;
    const r = Math.min(red, max); setRed(r); setQty(Math.max(1, max));
  }, [max, qty, red, step]);
  const sum = (n: number, r: number) => (n - (rp != null ? r : 0)) * price + (rp != null ? r * rp : 0);
  const items = (n: number) => [{ item_id: `${p.slug}-${p.category.code}`, item_name: p.title, item_category: p.category.name, price: price / 100, quantity: n }];

  async function reserve() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/holds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: p.slug, quantity: qty, holdId: hold?.id ?? null }) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) { setMsg(ERR[j.error] ?? "Coś poszło nie tak. Spróbuj ponownie."); load(); return; }
    const h = { id: j.holdId as string, exp: new Date(j.expiresAt).getTime(), qty, red: rp ? red : 0, seatIds: j.seatIds as number[] };
    setHold(h); setStep("form");
    track("hold");
    dl("add_to_cart", { ecommerce: { currency: "PLN", value: sum(qty, red) / 100, items: items(qty) } });
    try { sessionStorage.setItem(holdKey, JSON.stringify(h)); } catch {}
  }

  // zmiana liczby biletów już po rezerwacji: rezerwacja jest przestawiana na nową liczbę (z opóźnieniem, żeby kilka kliknięć dało jedno zapytanie)
  const [rehold, setRehold] = useState(false);
  useEffect(() => {
    if (step !== "form" || !hold) return;
    if (qty === hold.qty) {
      setRehold(false);
      if ((red ?? 0) !== (hold.red ?? 0)) { const h = { ...hold, red }; setHold(h); try { sessionStorage.setItem(holdKey, JSON.stringify(h)); } catch {} }
      return;
    }
    setRehold(true);
    const t = setTimeout(async () => {
      const r = await fetch("/api/holds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: p.slug, quantity: qty, holdId: hold.id }) });
      const j = await r.json().catch(() => ({}));
      setRehold(false);
      if (!r.ok) {
        setMsg(ERR[j.error] ?? "Nie udało się zmienić liczby biletów.");
        if (j.error === "HOLD_EXPIRED") { setHold(null); setStep("select"); try { sessionStorage.removeItem(holdKey); } catch {} }
        else { setQty(hold.qty); setRed(hold.red ?? 0); }
        load(); return;
      }
      setMsg("");
      const h = { id: j.holdId as string, exp: new Date(j.expiresAt).getTime(), qty, red: rp ? red : 0, seatIds: j.seatIds as number[] };
      setHold(h);
      try { sessionStorage.setItem(holdKey, JSON.stringify(h)); } catch {}
      load();
    }, 450);
    return () => { clearTimeout(t); };
  }, [qty, red, step, hold, holdKey, p.slug, rp, load]);

  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!hold || rehold) return;
    const f = new FormData(e.currentTarget);
    setBusy(true); setMsg("");
    dl("begin_checkout", { ecommerce: { currency: "PLN", value: sum(hold.qty, hold.red ?? 0) / 100, items: items(hold.qty) } });
    const r = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delivery: p.shipping?.length ? deliveryFromForm(f) : undefined, holdId: hold.id, fullName: f.get("name"), email: f.get("email"), phone: f.get("phone") || undefined, invoice: invoiceFromForm(f), terms: f.get("terms") === "on", marketing: f.get("marketing") === "on", abVariant: abVariant(), theme: activeTheme(), reducedSeatIds: (hold.seatIds ?? []).slice(0, hold.red ?? 0) }),
    });
    const j = await r.json();
    if (!r.ok) { setBusy(false); setMsg(ERR[j.error] ?? "Coś poszło nie tak."); if (j.error === "HOLD_EXPIRED") { setHold(null); setStep("select"); load(); } return; }
    setStep("pay");
    try { sessionStorage.removeItem(holdKey); } catch {}
    window.location.href = j.checkoutUrl;
  }

  const n = qty;
  const nr = red;
  const total = sum(n, nr);
  const [ship, setShip] = useState(0);
  const [shipMethod, setShipMethod] = useState("email");
  const fee = shipMethod !== "email" ? COLLECTOR_FEE_GROSZE * n : 0;
  const editable = step !== "pay" && !busy;
  // dwa liczniki: normalne i ulgowe (łącznie maks. `max`)
  // przy limicie „+” po jednej stronie zamienia bilet z drugiej (np. normalny → ulgowy)
  const setBoth = (norm: number, r: number) => { const t = Math.max(1, norm + r); setRed(r); setQty(t); };
  const setNorm = (v: number) => { const nv = Math.max(0, Math.min(v, max)); const r = Math.min(red, max - nv); setBoth(nv === 0 && r === 0 ? 1 : nv, r); };
  const setRedN = (v: number) => { const r = Math.max(0, Math.min(v, max)); const nv = Math.min(qty - red, max - r); setBoth(nv, r); };
  const left = hold ? Math.max(0, Math.round((hold.exp - now) / 1000)) : 0;
  const soldOut = free === 0;

  return (
    <aside className="ga card" aria-label="Bilety">
      <div className="ga-head">
        <div>
          <b>{p.category.name}</b>
          <span className="note">{p.category.description}</span>
        </div>
        {p.showPrices && <span className="ga-price">{zl(price)}</span>}
      </div>
      {p.doorNote && <p className="note" style={{ margin: "6px 0 0" }}>{p.doorNote}</p>}

      {!open ? (
        <div className="soon-box" style={{ marginTop: 14 }}>
          <p><b>{p.salesEnded ? "Sprzedaż online zakończona." : (p.soonTitle ? `${p.soonTitle}.` : "Sprzedaż biletów ruszy wkrótce.")}</b></p>
          <p>{p.salesEnded ? (p.doorNote ?? "Bilety będą dostępne przy wejściu.") : p.soonNote}</p>
        </div>
      ) : soldOut ? (
        <div className="soon-box" style={{ marginTop: 14 }}><p><b>Bilety online wyprzedane.</b></p><p>{p.doorNote ?? "Zapytaj organizatora o bilety przy wejściu."}</p></div>
      ) : <>
        {msg && <div className="msg" role="alert" style={{ marginTop: 12 }}>{msg}</div>}
        {hold && step === "form" && <div className="timer" role="timer">Bilety zarezerwowane jeszcze przez <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</b></div>}
        {rp == null ? (
          <div className="ga-qty" role="group" aria-label="Liczba biletów">
            <button type="button" aria-label="Mniej biletów" disabled={!editable || qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
            <output aria-live="polite">{nTickets(n)}</output>
            <button type="button" aria-label="Więcej biletów" disabled={!editable || qty >= max} onClick={() => setQty((q) => Math.min(max, q + 1))}>+</button>
          </div>
        ) : <>
          <div className="ga-types">
            <div className="ga-type"><div><b>Normalny</b>{p.showPrices && <span>{zl(price)}</span>}</div>
              <div className="ga-qty sm" role="group" aria-label="Bilety normalne">
                <button type="button" aria-label="Mniej biletów normalnych" disabled={!editable || n - nr <= 0 || (n - nr <= 1 && nr === 0)} onClick={() => setNorm(qty - red - 1)}>−</button>
                <output aria-live="polite">{n - nr}</output>
                <button type="button" aria-label="Więcej biletów normalnych" disabled={!editable || n - nr >= max} onClick={() => setNorm(qty - red + 1)}>+</button>
              </div></div>
            <div className="ga-type"><div><b>Ulgowy</b>{p.showPrices && <span>{zl(rp)}</span>}</div>
              <div className="ga-qty sm" role="group" aria-label="Bilety ulgowe">
                <button type="button" aria-label="Mniej biletów ulgowych" disabled={!editable || nr <= 0 || (nr <= 1 && n - nr === 0)} onClick={() => setRedN(red - 1)}>−</button>
                <output aria-live="polite">{nr}</output>
                <button type="button" aria-label="Więcej biletów ulgowych" disabled={!editable || nr >= max} onClick={() => setRedN(red + 1)}>+</button>
              </div></div>
          </div>
          {p.reduced?.info && <p className="note" style={{ margin: "6px 0 0" }}>Bilet ulgowy: {p.reduced.info}. Przy wejściu okaż dokument uprawniający do ulgi.</p>}
        </>}
        {free != null && free <= 30 && <p className="note" style={{ textAlign: "center", margin: "4px 0 0" }}>Zostało {nTickets(free)} online.</p>}
        <div className="total"><span>{rp != null ? nTickets(n) : "Razem"}</span><span className="big">{zl(total)}</span></div>
        {step === "select" && <button className="btn block" disabled={busy} onClick={reserve}>{busy ? "Rezerwuję…" : "Rezerwuję i przechodzę dalej"}</button>}
        {step !== "select" && (
          <form onSubmit={pay}>
            <label htmlFor="name">Imię i nazwisko</label><input id="name" name="name" type="text" required minLength={3} autoComplete="name" />
            <label htmlFor="email">E-mail na bilety</label><input id="email" name="email" type="email" required autoComplete="email" />
            <label htmlFor="phone">{shipMethod === "email" ? "Telefon (opcjonalnie)" : "Telefon (do kuriera lub SMS z Paczkomatu)"}</label><input id="phone" name="phone" type="tel" autoComplete="tel" required={shipMethod !== "email"} minLength={shipMethod !== "email" ? 9 : undefined} />
            {p.shipping && p.shipping.length > 0 && <DeliveryFields options={p.shipping} allowEmail onMethod={(c, pr) => { setShipMethod(c); setShip(pr); }} />}
            {shipMethod !== "email" && <div className="total"><span>Bilety {zl(total)} + opłata kolekcjonerska {zl(fee)} + dostawa {zl(ship)}</span><span className="big">{zl(total + fee + ship)}</span></div>}
            <InvoiceFields />
            <CheckoutConsents />
            <button className="btn block" disabled={busy || rehold}>{busy ? "Przechodzę do płatności…" : rehold ? "Aktualizuję rezerwację…" : `Kupuję i płacę ${zl(total + fee + ship)}`}</button>
            <p className="note">BLIK, przelew, karta, Apple Pay lub Google Pay na bezpiecznej stronie operatora płatności.</p>
            <button type="button" className="btn ghost block" style={{ marginTop: 8 }} onClick={() => { setStep("select"); setMsg(""); }} disabled={busy}>Zmień bilety</button>
          </form>
        )}
        <p className="note" style={{ marginTop: 10 }}>Bilety nienumerowane – na sali wolny wybór miejsca. Bilet PDF z kodem QR przyjdzie e-mailem.</p>
      </>}
    </aside>
  );
}
