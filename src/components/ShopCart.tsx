"use client";
import { useRef, useState } from "react";
import DeliveryFields, { deliveryFromForm, type ShipOption } from "./DeliveryFields";

export type ShopDisc = {
  slug: string; title: string; artist: string; description: string | null; price_grosze: number; available: boolean; soldOut: boolean;
  cover: string | null; tone: [string, string]; year?: string; tracks: { title: string; preview?: string }[]; longText: string[];
};

const zl = (g: number) => (g / 100).toLocaleString("pl-PL", { minimumFractionDigits: g % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " zł";
const ERR: Record<string, string> = {
  OUT_OF_STOCK: "Tej płyty nie mamy już w takiej liczbie. Zmniejsz liczbę sztuk.", PRODUCT_UNAVAILABLE: "Ta płyta nie jest teraz w sprzedaży.",
  SHIPPING_INVALID: "Sprawdź dane dostawy: kod Paczkomatu (np. WRO01M) albo adres i telefon.", INVALID_INPUT: "Uzupełnij wszystkie pola i zaakceptuj regulamin.",
  PAYMENT_ERROR: "Nie udało się połączyć z operatorem płatności. Spróbuj ponownie za chwilę.", CART_EMPTY: "Dodaj płytę do zamówienia.",
};

/** Dwie płyty z odsłuchem (fragmenty 30 s), koszyk i formularz zamówienia z dostawą. */
export default function ShopCart({ discs, shipping }: { discs: ShopDisc[]; shipping: ShipOption[] }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [ship, setShip] = useState(shipping[0]?.price_grosze ?? 0);
  const [playing, setPlaying] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function play(src: string) {
    if (!audio.current) { audio.current = new Audio(); audio.current.addEventListener("ended", () => setPlaying(null)); }
    const a = audio.current;
    if (playing === src) { a.pause(); setPlaying(null); return; }
    a.src = src; a.currentTime = 0; a.play().then(() => setPlaying(src)).catch(() => setPlaying(null));
  }
  const add = (slug: string, d: number) => setQty((q) => ({ ...q, [slug]: Math.max(0, Math.min(10, (q[slug] ?? 0) + d)) }));
  const items = discs.filter((d) => (qty[d.slug] ?? 0) > 0);
  const sum = items.reduce((s, d) => s + d.price_grosze * qty[d.slug], 0);

  async function order(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!items.length) { setMsg(ERR.CART_EMPTY); return; }
    const f = new FormData(e.currentTarget);
    const delivery = deliveryFromForm(f);
    setBusy(true); setMsg("");
    const r = await fetch("/api/shop/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: items.map((d) => ({ slug: d.slug, qty: qty[d.slug] })), fullName: f.get("name"), email: f.get("email"), phone: f.get("phone"), terms: f.get("terms") === "on", marketing: f.get("marketing") === "on", delivery }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setBusy(false); setMsg(ERR[j.error] ?? "Coś poszło nie tak. Spróbuj ponownie."); return; }
    window.location.href = j.checkoutUrl;
  }

  return (
    <>
      <div className="cds">
        {discs.map((d) => {
          const first = d.tracks.find((t) => t.preview)?.preview;
          return (
            <article key={d.slug} className="cd" id={d.slug}>
              <div className="cd-art">
                <span className={`cd-vinyl${playing && d.tracks.some((t) => t.preview === playing) ? " spin" : ""}`} style={{ ["--c2" as string]: d.tone[1] }} aria-hidden="true" />
                <div className="cd-cover" style={{ ["--c1" as string]: d.tone[0], ["--c2" as string]: d.tone[1] }}>
                  {d.cover
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={d.cover} alt={`Okładka płyty ${d.artist} – ${d.title}`} />
                    : <span className="cd-ph"><small>{d.artist}</small><b>{d.title}</b></span>}
                </div>
                {first && <button type="button" className="cd-play" aria-label={playing === first ? `Zatrzymaj: ${d.title}` : `Posłuchaj fragmentu: ${d.title}`} onClick={() => play(first)}>
                  {playing === first ? <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg> : <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>}
                </button>}
              </div>
              <div className="cd-body">
                <p className="kicker">{d.artist}{d.year ? ` · ${d.year}` : ""}</p>
                <h2>{d.title}</h2>
                {d.longText.map((t) => <p key={t.slice(0, 20)}>{t}</p>)}
                <ol className="cd-tracks">
                  {d.tracks.map((t) => (
                    <li key={t.title}>
                      {t.preview ? <button type="button" className={playing === t.preview ? "on" : ""} onClick={() => play(t.preview!)} aria-label={`${playing === t.preview ? "Zatrzymaj" : "Odtwórz 30 s"}: ${t.title}`}>{playing === t.preview ? "❚❚" : "▶"}</button> : <span className="nb" aria-hidden="true" />}
                      <span>{t.title}</span>{t.preview && <small>30 s</small>}
                    </li>
                  ))}
                </ol>
                <div className="cd-buy">
                  <span className="price">{d.available ? zl(d.price_grosze) : d.soldOut ? "Wyprzedane" : "Wkrótce w sprzedaży"}</span>
                  {d.available && <div className="qty" role="group" aria-label={`Liczba sztuk: ${d.title}`}>
                    <button type="button" onClick={() => add(d.slug, -1)} disabled={!qty[d.slug]} aria-label="Mniej">−</button>
                    <b aria-live="polite">{qty[d.slug] ?? 0}</b>
                    <button type="button" onClick={() => { add(d.slug, 1); }} aria-label="Więcej">+</button>
                  </div>}
                  {d.available && !qty[d.slug] && <button type="button" className="btn" onClick={() => { add(d.slug, 1); setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}>Do koszyka</button>}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {discs.some((d) => d.available) && (
        <section className="shop-order" aria-labelledby="order-h">
          <h2 id="order-h">Zamówienie</h2>
          {items.length ? (
            <ul className="cart">{items.map((d) => <li key={d.slug}><div><b>{d.artist} – {d.title}</b><br />{qty[d.slug]} × {zl(d.price_grosze)}</div><span className="p">{zl(qty[d.slug] * d.price_grosze)}</span></li>)}</ul>
          ) : <p className="muted">Dodaj płytę przyciskiem „Do koszyka”.</p>}
          <form ref={formRef} onSubmit={order}>
            <label htmlFor="name">Imię i nazwisko</label><input id="name" name="name" type="text" required minLength={3} autoComplete="name" />
            <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" />
            <label htmlFor="phone">Telefon (do kuriera lub SMS z Paczkomatu)</label><input id="phone" name="phone" type="tel" required minLength={9} autoComplete="tel" />
            <DeliveryFields options={shipping} onMethod={(_, p) => setShip(p)} />
            <div className="total"><span>Płyty {zl(sum)} + dostawa {zl(ship)}</span><span className="big">{zl(sum + (items.length ? ship : 0))}</span></div>
            <label className="check"><input type="checkbox" name="terms" required /> <span>Akceptuję <a href="/regulamin" target="_blank">regulamin</a>. Wiem, że mogę odstąpić od umowy w ciągu 14 dni od otrzymania paczki – z wyjątkiem płyty, której fabryczne opakowanie zostało otwarte.</span></label>
            {msg && <div className="msg" role="alert">{msg}</div>}
            <button className="btn block" disabled={busy || !items.length}>{busy ? "Przechodzę do płatności…" : `Zamawiam i płacę ${zl(sum + (items.length ? ship : 0))}`}</button>
            <p className="note">BLIK, przelew, karta, Apple Pay lub Google Pay. Paragon dostaniesz mailem.</p>
          </form>
        </section>
      )}
    </>
  );
}
