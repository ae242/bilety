import type { Metadata } from "next";
import Image from "next/image";
import ThemeToggle from "@/components/ThemeToggle";
import { LINK } from "@/lib/fandango";

export const metadata: Metadata = { title: { absolute: "Newsletter – Fandango Polska" }, robots: { index: false, follow: false } };

const MSG: Record<string, { h: string; em: string; p: string }> = {
  ok: { h: "Zapis", em: "potwierdzony", p: "Dziękujemy! Jesteś na liście newslettera Fandango Polska. Napiszemy, gdy ruszy przedsprzedaż albo ogłosimy program festiwalu." },
  expired: { h: "Link", em: "wygasł", p: "Link potwierdzający działa 7 dni. Zapisz się jeszcze raz na stronie – wyślemy nowy." },
  invalid: { h: "Coś", em: "nie tak", p: "Ten link jest niepoprawny. Skopiuj go z maila w całości albo zapisz się jeszcze raz." },
  error: { h: "Chwilowy", em: "problem", p: "Nie udało się teraz zapisać adresu. Kliknij link z maila za kilka minut albo napisz do nas: bilety@elfandango.pl." },
};

export default async function NewsletterDone({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const m = MSG[status ?? ""] ?? MSG.invalid;
  return (
    <div className="fd fd-a">
      <main className="fd-done">
        <ThemeToggle />
        <a href="https://elfandango.pl/" className="fd-brand" aria-label="Fandango Polska – strona główna">
          <Image src="/img/fandango-logo-kolor.png" unoptimized alt="" width={400} height={400} sizes="44px" className="fd-logo" />
          <span>Fandango<small>Polska</small></span>
        </a>
        <p className="fd-kicker">Newsletter</p>
        <h1>{m.h} <em>{m.em}</em></h1>
        <p className="fd-lead">{m.p}</p>
        <div className="fd-row">
          <a className="fd-btn" href="https://elfandango.pl/">Strona główna</a>
          <a className="fd-btn ghost" href={LINK.tickets}>Bilety na koncerty</a>
        </div>
      </main>
    </div>
  );
}
