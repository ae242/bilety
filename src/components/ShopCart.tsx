"use client";
import { ticketsAnchor } from "@/lib/domain";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cdnImg } from "@/lib/imageLoader";
import { dl } from "./Analytics";
import DeliveryFields, { deliveryFromForm, type ShipOption } from "./DeliveryFields";

export type ShopDisc = {
  slug: string; title: string; artist: string; description: string | null; price_grosze: number; available: boolean; soldOut: boolean;
  path: string; about: string; cover: string; kicker: string; subtitle: string; blurb: string; badges?: [string, string][]; year?: string; navy?: boolean; tracks: { title: string; preview?: string }[]; listen?: string;
};
export type ShopSet = { slugs: string[]; price_grosze: number; full_grosze: number };

const zl = (g: number) => (g / 100).toLocaleString("pl-PL", { minimumFractionDigits: g % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " zł";
const ERR: Record<string, string> = {
  OUT_OF_STOCK: "Tej płyty nie mamy już w takiej liczbie. Zmniejsz liczbę sztuk.", PRODUCT_UNAVAILABLE: "Ta płyta nie jest teraz w sprzedaży.",
  SHIPPING_INVALID: "Sprawdź dane dostawy: kod Paczkomatu (np. WRO01M) albo adres i telefon.", INVALID_INPUT: "Uzupełnij wszystkie pola i zaakceptuj regulamin.",
  PAYMENT_ERROR: "Nie udało się połączyć z operatorem płatności. Spróbuj ponownie za chwilę.", CART_EMPTY: "Dodaj płytę do zamówienia.",
};

/** Strona płyt: oferta na górze, dwie płyty z odsłuchem (fragmenty 30 s), zestaw, koszyk i zamówienie z dostawą. */
/** Okładka w rozmiarze dopasowanym do ekranu (warianty WebP z scripts/img-variants.sh, z CDN). */
function cover(src: string, sizes: string) {
  const at = (w: number) => cdnImg(src.replace(/\.jpg$/, `.w${w}.webp`));
  return { src: at(640), srcSet: `${at(400)} 400w, ${at(640)} 640w`, sizes, width: 640, height: 640, decoding: "async" as const };
}

export default function ShopCart({ discs, shipping, bundle, single = false }: { discs: ShopDisc[]; shipping: ShipOption[]; bundle: ShopSet | null; single?: boolean }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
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
  const gaItem = (d: ShopDisc, n = 1) => ({ item_id: `${d.artist} – ${d.title}`, item_name: `${d.artist} – ${d.title}`, item_category: "Płyta CD", price: d.price_grosze / 100, quantity: n });
  const gaAdd = (list: ShopDisc[]) => { if (list.length) dl("add_to_cart", { ecommerce: { currency: "PLN", value: list.reduce((s, d) => s + d.price_grosze, 0) / 100, items: list.map((d) => gaItem(d)) } }); };
  const add = (slug: string, d: number) => {
    const disc = discs.find((x) => x.slug === slug);
    if (d > 0 && disc && (qty[slug] ?? 0) < 10) gaAdd([disc]);
    setQty((q) => ({ ...q, [slug]: Math.max(0, Math.min(10, (q[slug] ?? 0) + d)) }));
  };
  const viewed = useRef(false);
  useEffect(() => {
    const list = discs.filter((d) => d.available);
    if (viewed.current || !list.length) return;
    viewed.current = true;
    dl("view_item", { ecommerce: { currency: "PLN", value: Math.min(...list.map((d) => d.price_grosze)) / 100, items: list.map((d) => gaItem(d)) } });
  });
  const items = discs.filter((d) => (qty[d.slug] ?? 0) > 0);
  const sets = bundle ? Math.min(...bundle.slugs.map((s) => qty[s] ?? 0)) : 0;
  const saved = bundle ? sets * (bundle.full_grosze - bundle.price_grosze) : 0;
  const sum = items.reduce((s, d) => s + d.price_grosze * qty[d.slug], 0) - saved;
  const count = items.reduce((s, d) => s + qty[d.slug], 0);
  const toOrder = () => setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  const takeSet = () => {
    if (!bundle) return;
    gaAdd(discs.filter((d) => bundle.slugs.includes(d.slug) && !qty[d.slug]));
    setQty((q) => ({ ...q, ...Object.fromEntries(bundle.slugs.map((s) => [s, Math.max(1, q[s] ?? 0)])) }));
    toOrder();
  };
  const price = (c: string) => shipping.find((s) => s.code === c)?.price_grosze;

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
    dl("begin_checkout", { ecommerce: { currency: "PLN", value: (sum + ship) / 100, items: items.map((d) => gaItem(d, qty[d.slug])) } });
    window.location.href = j.checkoutUrl;
  }

  return (
    <>
      {!single && <header className="shop-hero">
        <div className="shop-hero-txt">
          <p className="kicker">Płyty CD · Fandango Polska</p>
          <h1>Flamenco, które zabierzesz do domu</h1>
          <p className="lead">Dwie płyty od organizatorów Festiwalu Flamenco Miasto Krasnali. Posłuchaj przed zakupem.</p>
          <div className="shop-cta">
            {bundle
              ? <button type="button" className="btn" onClick={takeSet}>Obie płyty za {zl(bundle.price_grosze)}</button>
              : <a className="btn" href="#plyty">Wybierz płytę</a>}
            <a className="btn ghost" href="#plyty">▶ Posłuchaj</a>
          </div>
          <ul className="shop-trust">
            {price("paczkomat") != null && <li>Paczkomat InPost {zl(price("paczkomat")!)}</li>}
            {price("kurier") != null && <li>Kurier {zl(price("kurier")!)}</li>}
            <li>BLIK, karta, przelew</li><li>Paragon mailem</li>
          </ul>
        </div>
        <div className="shop-hero-art">
          {discs.map((d) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={d.slug} {...cover(d.cover, "(max-width: 820px) 54vw, 340px")} fetchPriority="high" alt={`Okładka płyty ${d.artist} – ${d.title}`} />
          ))}
        </div>
      </header>}

      <div className={single ? "cds one" : "cds"} id="plyty">
        {discs.map((d) => {
          const first = d.tracks.find((t) => t.preview)?.preview;
          // zwinięta lista pokazuje 3 utwory, w pierwszej kolejności te z odsłuchem
          const shown = new Set([...d.tracks.filter((t) => t.preview), ...d.tracks.filter((t) => !t.preview)].slice(0, 3));
          const rest = d.tracks.length - shown.size;
          return (
            <article key={d.slug} className={`cd${d.navy ? " navy" : ""}`} id={d.slug}>
              <div className="cd-head">
                <div className="cd-art">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img {...cover(d.cover, "(max-width: 820px) 36vw, 190px")} alt={`${d.artist} – ${d.title}`} loading={single ? "eager" : "lazy"} fetchPriority={single ? "high" : "auto"} />
                  {first && <button type="button" className="cd-play" aria-label={playing === first ? `Zatrzymaj: ${d.title}` : `Posłuchaj fragmentu: ${d.title}`} onClick={() => play(first)}>
                    {playing === first ? <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg> : <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>}
                  </button>}
                </div>
                <div className="cd-title">
                  <p className="kicker">{d.kicker}</p>
                  {single ? <h1>{d.title}</h1> : <h2><Link href={`/plyty/${d.path}`}>{d.title}</Link></h2>}
                  <p>{d.subtitle}</p>
                </div>
              </div>
              {d.badges && <ul className="cd-badges">{d.badges.map(([a, b]) => <li key={b}><b>{a}</b><span>{b}</span></li>)}</ul>}
              <ol className="cd-tracks">
                {d.tracks.map((t) => (
                  <li key={t.title} hidden={!open[d.slug] && !shown.has(t)}>
                    {t.preview ? <button type="button" className={playing === t.preview ? "on" : ""} onClick={() => play(t.preview!)} aria-label={`${playing === t.preview ? "Zatrzymaj" : "Odtwórz 30 s"}: ${t.title}`}>{playing === t.preview ? "❚❚" : "▶"}</button> : <span className="nb" aria-hidden="true" />}
                    <span>{t.title}</span>{t.preview && <small>0:30</small>}
                  </li>
                ))}
              </ol>
              {rest > 0 && <button type="button" className="cd-more" aria-expanded={!!open[d.slug]} onClick={() => setOpen((o) => ({ ...o, [d.slug]: !o[d.slug] }))}>{open[d.slug] ? "Zwiń listę" : `Pokaż pozostałe utwory (${rest})`}</button>}
              {d.listen && <a className="cd-listen" href={d.listen} target="_blank" rel="noopener">Posłuchaj całej płyty (Spotify, Apple Music, Deezer…) ↗</a>}
              <p className="cd-blurb">{d.blurb}</p>
              <div className="cd-buy">
                <span className="price">{d.available ? zl(d.price_grosze) : d.soldOut ? "Wyprzedane" : "Wkrótce w sprzedaży"}</span>
                {d.available && (qty[d.slug]
                  ? <div className="qty" role="group" aria-label={`Liczba sztuk: ${d.title}`}>
                      <button type="button" onClick={() => add(d.slug, -1)} aria-label="Mniej">−</button>
                      <b aria-live="polite">{qty[d.slug]}</b>
                      <button type="button" onClick={() => add(d.slug, 1)} aria-label="Więcej">+</button>
                    </div>
                  : <button type="button" className="btn" onClick={() => add(d.slug, 1)}>Dodaj do koszyka</button>)}
              </div>
            </article>
          );
        })}
      </div>

      {bundle && (
        <section className="shop-set" aria-label="Zestaw obu płyt">
          <div>
            <h2>Zestaw: obie płyty, jedna przesyłka</h2>
            <p>{zl(bundle.price_grosze)} zamiast {zl(bundle.full_grosze)} osobno. Dostawę płacisz raz.</p>
          </div>
          <button type="button" className="btn" onClick={takeSet}>Biorę zestaw</button>
        </section>
      )}

      {discs.some((d) => d.available) && (
        <section className="shop-order" aria-labelledby="order-h">
          <h2 id="order-h">Zamówienie</h2>
          {items.length ? (
            <ul className="cart">{items.map((d) => <li key={d.slug}><div><b>{d.artist} – {d.title}</b><br />{qty[d.slug]} × {zl(d.price_grosze)}</div><span className="p">{zl(qty[d.slug] * d.price_grosze)}</span></li>)}{saved > 0 && <li><div><b>Rabat za zestaw</b></div><span className="p">−{zl(saved)}</span></li>}</ul>
          ) : <p className="muted">Dodaj płytę przyciskiem „Do koszyka”.</p>}
          <form ref={formRef} onSubmit={order}>
            <label htmlFor="name">Imię i nazwisko</label><input id="name" name="name" type="text" required minLength={3} autoComplete="name" />
            <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" />
            <label htmlFor="phone">Telefon (do kuriera lub SMS z Paczkomatu)</label><input id="phone" name="phone" type="tel" required minLength={9} autoComplete="tel" />
            <DeliveryFields options={shipping} onMethod={(_, p) => setShip(p)} />
            <div className="total"><span>Płyty {zl(sum)} + dostawa {zl(ship)}</span><span className="big">{zl(sum + (items.length ? ship : 0))}</span></div>
            <label className="check"><input type="checkbox" name="terms" required /> <span>Akceptuję <a href="/regulamin" target="_blank">regulamin</a>. Wiem, że mogę odstąpić od umowy w ciągu 14 dni od otrzymania paczki – z wyjątkiem płyty, której fabryczne opakowanie zostało otwarte. Koszt odesłania ponoszę ja (<a href="/zwroty-plyt" target="_blank">zasady zwrotów</a>).</span></label>
            {msg && <div className="msg" role="alert">{msg}</div>}
            <button className="btn block" disabled={busy || !items.length}>{busy ? "Przechodzę do płatności…" : `Zamawiam i płacę ${zl(sum + (items.length ? ship : 0))}`}</button>
            <p className="note">BLIK, przelew, karta, Apple Pay lub Google Pay. Paragon dostaniesz mailem.</p>
          </form>
        </section>
      )}

      <section className="shop-live">
        <div>
          <h2>Posłuchaj tej muzyki na żywo</h2>
          <p className="muted">Koncerty organizowane przez Fandango Polska.</p>
        </div>
        <Link className="btn ghost" href={ticketsAnchor("koncerty")}>Zobacz koncerty</Link>
      </section>

      {count > 0 && (
        <div className="shop-bar">
          <div><b>Koszyk: {count} {count === 1 ? "płyta" : count < 5 ? "płyty" : "płyt"}</b><span>{zl(sum)} + dostawa {zl(ship)}</span></div>
          <button type="button" className="btn" onClick={toOrder}>Zamów · {zl(sum + ship)}</button>
        </div>
      )}
    </>
  );
}
