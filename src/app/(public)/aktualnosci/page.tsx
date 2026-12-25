import { SHOP_DOMAIN, SHOP_ARTICLES, TICKETS_HOME } from "@/lib/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { liveArticles } from "@/lib/articles";

import { breadcrumbs, jsonLdScript, organization, site } from "@/lib/seo";
import { TZ } from "@/lib/format";

const fmtDate = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

export const metadata: Metadata = {
  title: { absolute: "Aktualności – Jesse Cook w Polsce 2027" },
  description: "Zapowiedzi, poradniki dla widzów i teksty o muzyce przed koncertami Jessego Cooka we Wrocławiu (NFM) i w Warszawie (Filharmonia Narodowa).",
  alternates: { canonical: "/aktualnosci", types: { "application/rss+xml": "/rss.xml" } },
  openGraph: { type: "website", url: "/aktualnosci", title: "Aktualności – Jesse Cook w Polsce 2027", locale: "pl_PL", siteName: "Jesse Cook w Polsce 2027", images: [{ url: "/img/jesse-cook-16x9.jpg", width: 1920, height: 1080, alt: "Jesse Cook z gitarą" }] },
  twitter: { card: "summary_large_image", images: ["/img/jesse-cook-16x9.jpg"] },
};


export const revalidate = 300;

export default async function News() {
  const list = (await liveArticles(SHOP_ARTICLES));
  const graph = [
    organization(),
    { "@type": "CollectionPage", "@id": `${site()}/aktualnosci#page`, url: `${site()}/aktualnosci`, name: "Aktualności – Jesse Cook w Polsce 2027", inLanguage: "pl-PL",
      mainEntity: { "@type": "ItemList", itemListElement: list.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${site()}/aktualnosci/${a.slug}`, name: a.title })) } },
    breadcrumbs([{ name: "Jesse Cook w Polsce 2027", url: `${site()}${TICKETS_HOME}` }, { name: "Aktualności", url: `${site()}/aktualnosci` }]),
  ];
  return (
    <main className="sec">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <div className="wrap">
        <nav className="crumbs2" aria-label="Ścieżka"><Link href={TICKETS_HOME}>Jesse Cook w Polsce</Link> / <span>Aktualności</span></nav>
        <p className="eyebrow">Aktualności</p>
        <h1 className="sec-h">Wiadomości i poradniki przed koncertami</h1>
        <div className="news-grid">
          {list.map((a) => (
            <article key={a.slug} className="news-card">
              <p className="news-meta">{a.section}{a.city ? ` · ${a.city}` : ""} · <time dateTime={a.published}>{fmtDate(a.published)}</time></p>
              <h2><Link href={`/aktualnosci/${a.slug}`}>{a.title}</Link></h2>
              <p>{a.lead}</p>
              <Link href={`/aktualnosci/${a.slug}`} className="news-more">Czytaj dalej →</Link>
            </article>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 28 }}>Kanał RSS dla redakcji i czytników: <a href="/rss.xml">{SHOP_DOMAIN}/rss.xml</a> · Materiały prasowe: <Link href="/dla-mediow">Dla mediów</Link></p>
      </div>
    </main>
  );
}
