import { articleStatus } from "@/lib/article-status";
import TicketStatus from "@/components/news/TicketStatus";
import { SHOP_ARTICLES, TICKETS_HOME } from "@/lib/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ARTICLES, articleAuthor, articleImage, articleUrl } from "@/lib/news";
import { liveArticle, liveArticles } from "@/lib/articles";
import ArticleBody from "@/components/news/ArticleBody";
import { PEOPLE } from "@/lib/org";
import { breadcrumbs, jsonLdScript, newsArticle, organization, site } from "@/lib/seo";
import { TZ } from "@/lib/format";

export const dynamicParams = true;
export const revalidate = 300;

export function generateStaticParams() { return ARTICLES.map((a) => ({ slug: a.slug })); }

const fmt = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await liveArticle((await params).slug);
  if (!a) return {};
  return {
    title: { absolute: a.seoTitle ?? (a.title.length > 45 ? a.title : `${a.title} | Jesse Cook w Polsce`) },
    description: a.lead.slice(0, 160),
    keywords: a.keywords,
    alternates: { canonical: articleUrl(a, site()), ...{ types: { "application/rss+xml": [{ url: "/rss.xml", title: "Fandango Polska – aktualności" }] } } },
    authors: PEOPLE[articleAuthor(a)] ? [{ name: PEOPLE[articleAuthor(a)].name, url: `/autor/${articleAuthor(a)}` }] : undefined,
    openGraph: { type: "article", locale: "pl_PL", title: a.title, description: a.lead, url: `/aktualnosci/${a.slug}`, publishedTime: a.published, modifiedTime: (await articleStatus(a)).modified ?? a.published, authors: PEOPLE[articleAuthor(a)] ? [`/autor/${articleAuthor(a)}`] : undefined, section: a.section, tags: a.keywords, images: [{ url: articleImage(a).src, width: articleImage(a).w, height: articleImage(a).h, alt: articleImage(a).alt }] },
    twitter: { card: "summary_large_image", title: a.title, description: a.lead, images: [articleImage(a).src] },
    robots: { "max-image-preview": "large", "max-snippet": -1 },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = await liveArticle((await params).slug);
  if (!a) notFound();
  if (a.home === "fandango") permanentRedirect(articleUrl(a, site()));
  const more = (await liveArticles(SHOP_ARTICLES)).filter((x) => x.slug !== a.slug).slice(0, 3);
  const { events, modified } = await articleStatus(a);
  const author = PEOPLE[articleAuthor(a)];
  const graph = [organization(), newsArticle(a, modified), breadcrumbs([{ name: "Jesse Cook w Polsce 2027", url: `${site()}${TICKETS_HOME}` }, { name: "Aktualności", url: `${site()}/aktualnosci` }, { name: a.title, url: `${site()}/aktualnosci/${a.slug}` }])];
  return (
    <main className="sec">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <article className="wrap article">
        <nav className="crumbs2" aria-label="Ścieżka"><Link href={TICKETS_HOME}>Jesse Cook w Polsce</Link> / <Link href="/aktualnosci">Aktualności</Link></nav>
        <p className="eyebrow">{a.section}{a.city ? ` · ${a.city}` : ""}</p>
        <h1 className="article-h">{a.title}</h1>
        <p className="news-meta">
          Autor: <Link href={`/autor/${author.slug}`} rel="author">{author.name}</Link>, {author.role.charAt(0).toLowerCase() + author.role.slice(1)}<br />
          Opublikowano <time dateTime={a.published}>{fmt(a.published)}</time>{modified ? <> · Zaktualizowano <time dateTime={modified}>{fmt(modified)}</time></> : null}
        </p>
        <TicketStatus events={events} />
        <p className="lead">{a.lead}</p>
        <ArticleBody a={a} />
        <div className="article-cta">
          {a.ctaLinks ? a.ctaLinks.map((l) => <Link key={l.href} href={l.href} className="btn">{l.label}</Link>) : a.event ? <Link href={`/${a.event}`} className="btn">{a.cta ?? `Koncert – ${a.city}: bilety i plan sali`}</Link> : <>
            <Link href="/jesse-cook-wroclaw-2027" className="btn">Bilety – Wrocław 28.11</Link>
            <Link href="/jesse-cook-warszawa-2027" className="btn">Bilety – Warszawa 1.12</Link>
          </>}
        </div>
      </article>
      <aside className="wrap" style={{ maxWidth: 860, marginTop: 40 }} aria-label="Więcej artykułów">
        <h2 style={{ fontSize: 26 }}>Czytaj także</h2>
        <ul className="more-list">{more.map((m) => <li key={m.slug}><Link href={`/aktualnosci/${m.slug}`}>{m.title}</Link></li>)}</ul>
      </aside>
    </main>
  );
}
