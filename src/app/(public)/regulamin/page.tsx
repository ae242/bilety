import { SHOP_DOMAIN } from "@/lib/domain";
import type { Metadata } from "next";
import { REGULAMIN_HTML, REGULAMIN_SINCE } from "@/content/regulamin";

export const metadata: Metadata = {
  title: { absolute: "Regulamin sprzedaży biletów i uczestnictwa w wydarzeniach – Bilety El Fandango" },
  description: `Zasady zakupu, płatności, dostarczania, zwrotu i reklamacji biletów oraz uczestnictwa w wydarzeniach organizowanych przez Fandango Polska (${SHOP_DOMAIN}).`,
  alternates: { canonical: "/regulamin" },
};

/** Spis paragrafów z nagłówków treści (§ 1 … § 20). */
const TOC = [...REGULAMIN_HTML.matchAll(/<h2 id="(par-\d+)">([^<]+)<\/h2>/g)].map((m) => ({ id: m[1], title: m[2] }));

export default function Regulamin() {
  return (
    <main className="wrap prose regulamin">
      <h1>Regulamin sprzedaży biletów i uczestnictwa w wydarzeniach Fandango</h1>
      <p className="muted">Serwis internetowy {SHOP_DOMAIN} · obowiązuje od {REGULAMIN_SINCE} · <a href="/regulamin.pdf" download>pobierz PDF</a></p>
      <nav className="reg-toc" aria-label="Spis treści">
        <ol>{TOC.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.title.replace(/^§\s*\d+\.\s*/, "")}</a></li>)}</ol>
      </nav>
      <div dangerouslySetInnerHTML={{ __html: REGULAMIN_HTML }} />
    </main>
  );
}
