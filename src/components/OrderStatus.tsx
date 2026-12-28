"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { dl } from "./Analytics";
import { freshPayment } from "@/lib/purchase";

type Item = { section: string; row_label: string; number: number; category: string; price: number };
const zl = (g: number) => (g / 100).toLocaleString("pl-PL") + " zł";

export default function OrderStatus({ token, initial, email, orderRef, eventTitle, googleWallet }: { token: string; initial: string; email: string; orderRef: string; eventTitle: string; googleWallet?: boolean }) {
  const [st, setSt] = useState(initial);
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [paidAt, setPaidAt] = useState<string | null>(null);
  const [ship, setShip] = useState<{ delivery: string; shipped: boolean; tracking: string | null; fee: number }>({ delivery: "email", shipped: false, tracking: null, fee: 0 });

  useEffect(() => {
    let stop = false, n = 0;
    async function tick() {
      const r = await fetch(`/api/orders/${token}`, { cache: "no-store" });
      if (r.ok) { const j = await r.json(); setSt(j.status); setItems(j.items); setTotal(j.total); setPaidAt(j.paidAt); setShip({ delivery: j.delivery ?? "email", shipped: !!j.shipped, tracking: j.tracking ?? null, fee: j.collectorFee ?? 0 }); if (j.status !== "pending") return; }
      if (!stop && ++n < 120) setTimeout(tick, n < 10 ? 2000 : 5000);
    }
    tick();
    return () => { stop = true; };
  }, [token]);

  // Zakup do GA4 – raz na zamówienie (zapamiętane w przeglądarce, żeby odświeżenie nie dublowało przychodu)
  useEffect(() => {
    if (st !== "paid" || !items.length || !freshPayment(paidAt)) return;
    try {
      const k = `purchase-${orderRef}`;
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, "1");
    } catch {}
    dl("purchase", { ecommerce: { transaction_id: orderRef, currency: "PLN", value: total / 100, items: items.map((i) => ({ item_id: `${i.section}-${i.row_label}-${i.number}`, item_name: eventTitle, item_category: i.category, item_variant: `${i.section} ${i.row_label}/${i.number}`, price: i.price / 100, quantity: 1 })) } });
  }, [st, items, total, paidAt, orderRef, eventTitle]);

  return (
    <section className="card" style={{ marginTop: 18 }} aria-live="polite">
      {st === "pending" && <><h2>Czekamy na potwierdzenie płatności…</h2><p className="muted">Zwykle trwa to kilka sekund. Nie zamykaj tej strony. Jeśli przerwałeś płatność, miejsca wrócą do sprzedaży po kilkudziesięciu minutach.</p></>}
      {st === "paid" && ship.delivery !== "email" && <><h2>Płatność przyjęta. {ship.delivery === "odbior" ? "Bilety kolekcjonerskie przygotujemy do odbioru" : "Bilet kolekcjonerski wyślemy pocztą"}</h2>
        <p className="muted">{ship.delivery === "odbior" ? <>Odbierzesz je osobiście – termin i miejsce ustalimy z Tobą.</> : ship.shipped ? <>Paczka jest w drodze{ship.tracking ? <> – numer przesyłki <b>{ship.tracking}</b></> : null}.</> : <>Wydrukujemy bilety i nadamy je {ship.delivery === "paczkomat" ? "do wybranego Paczkomatu InPost" : "kurierem pod podany adres"}. Potwierdzenie wysłaliśmy na <b>{email}</b>.</>} Do wejścia służy kod QR na wydrukowanym bilecie – zabierz go na koncert.</p></>}
      {st === "paid" && ship.delivery === "email" && <><h2>Płatność przyjęta. Bilety są gotowe!</h2><p className="muted">Wysłaliśmy je też na adres <b>{email}</b>. Sprawdź folder spam, jeśli nie widzisz wiadomości.</p>
        <div className="row" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <a className="btn" href={`/api/orders/${token}/tickets`}>Pobierz bilety (PDF)</a>
          {googleWallet && <a className="btn ghost wallet-btn" href={`/api/wallet/google/${token}`} rel="nofollow"><GWalletIcon /> Dodaj do Portfela Google</a>}
        </div></>}
      {(st === "cancelled" || st === "expired") && <><h2>Płatność nie została zakończona</h2><p className="muted">Zamówienie wygasło, a miejsca wróciły do sprzedaży. Możesz wybrać je ponownie.</p><Link className="btn" href="/">Wróć do koncertów</Link></>}
      {st === "conflict" && <><h2>Płatność dotarła po czasie</h2><p className="muted">Wybrane miejsca zostały w międzyczasie sprzedane. Skontaktujemy się z Tobą w sprawie zwrotu pieniędzy lub innych miejsc.</p></>}
      {st === "refunded" && <><h2>Zamówienie zwrócone</h2><p className="muted">Pieniądze zostały zwrócone, a bilety unieważnione.</p></>}
      {items.length > 0 && (
        <table style={{ marginTop: 16 }}><tbody>
          {items.map((i) => <tr key={`${i.section}${i.row_label}${i.number}`}><td>{i.section === "Wejściówka" ? "Bilet nienumerowany – wolny wybór miejsca" : `${i.section}, rząd ${i.row_label}, miejsce ${i.number}`}<br /><span className="note">{i.category}</span></td><td className="r">{zl(i.price)}</td></tr>)}
          {ship.fee > 0 && <tr><td>Opłata za bilet kolekcjonerski</td><td className="r">{zl(ship.fee)}</td></tr>}
          {ship.delivery !== "email" && ship.delivery !== "odbior" && <tr><td>Dostawa – {ship.delivery === "paczkomat" ? "Paczkomat InPost" : "kurier"}</td><td className="r">{zl(total - ship.fee - items.reduce((a, i) => a + i.price, 0))}</td></tr>}
          <tr><td><b>Razem</b></td><td className="r"><b>{zl(total)}</b></td></tr>
        </tbody></table>
      )}
    </section>
  );
}

/** Ikona portfela (neutralna, bez znaków towarowych). */
function GWalletIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M16 12.5h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M5 5l11-3 1 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}
