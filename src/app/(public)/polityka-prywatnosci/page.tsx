import type { Metadata } from "next";
import { POLITYKA_HTML, POLITYKA_SINCE } from "@/content/polityka";

export const metadata: Metadata = {
  title: { absolute: "Polityka prywatności – Bilety El Fandango" },
  description: "Jak Stowarzyszenie FANDANGO POLSKA przetwarza dane osobowe przy sprzedaży biletów w serwisie bilety.elfandango.pl: cele, odbiorcy, okresy przechowywania, prawa i pliki cookie.",
  alternates: { canonical: "/polityka-prywatnosci" },
};

const TOC = [...POLITYKA_HTML.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)].map((m) => ({ id: m[1], title: m[2] }));

export default function Privacy() {
  return (
    <main className="wrap prose regulamin">
      <h1>Polityka prywatności</h1>
      <p className="muted">Serwis internetowy bilety.elfandango.pl · obowiązuje od {POLITYKA_SINCE}</p>
      <nav className="reg-toc" aria-label="Spis treści">
        <ol>{TOC.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.title.replace(/^\d+\.\s*/, "")}</a></li>)}</ol>
      </nav>
      <div dangerouslySetInnerHTML={{ __html: POLITYKA_HTML }} />
    </main>
  );
}
