import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES, articleBySlug, articleImage, articlesSorted } from "@/lib/news";
import { breadcrumbs, jsonLdScript, newsArticle, organization, site } from "@/lib/seo";
import { TZ } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() { return ARTICLES.map((a) => ({ slug: a.slug })); }

const fmt = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = articleBySlug((await params).slug);
  if (!a) return {};
  return {
    title: { absolute: a.seoTitle ?? (a.title.length > 45 ? a.title : `${a.title} | Jesse Cook w Polsce`) },
    description: a.lead.slice(0, 160),
    keywords: a.keywords,
    alternates: { canonical: `/aktualnosci/${a.slug}` },
    openGraph: { type: "article", locale: "pl_PL", title: a.title, description: a.lead, url: `/aktualnosci/${a.slug}`, publishedTime: a.published, modifiedTime: a.updated ?? a.published, section: a.section, tags: a.keywords, images: [{ url: articleImage(a).src, width: articleImage(a).w, height: articleImage(a).h, alt: articleImage(a).alt }] },
    twitter: { card: "summary_large_image", title: a.title, description: a.lead, images: [articleImage(a).src] },
    robots: { "max-image-preview": "large", "max-snippet": -1 },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleBySlug((await params).slug);
  if (!a) notFound();
  const img = articleImage(a);
  const more = articlesSorted().filter((x) => x.slug !== a.slug).slice(0, 3);
  const graph = [organization(), newsArticle(a), breadcrumbs([{ name: "Jesse Cook w Polsce 2027", url: `${site()}/` }, { name: "Aktualności", url: `${site()}/aktualnosci` }, { name: a.title, url: `${site()}/aktualnosci/${a.slug}` }])];
  return (
    <main className="sec">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <article className="wrap article">
        <nav className="crumbs2" aria-label="Ścieżka"><Link href="/">Jesse Cook w Polsce</Link> / <Link href="/aktualnosci">Aktualności</Link></nav>
        <p className="eyebrow">{a.section}{a.city ? ` · ${a.city}` : ""}</p>
        <h1 className="article-h">{a.title}</h1>
        <p className="news-meta">Opublikowano <time dateTime={a.published}>{fmt(a.published)}</time>{a.updated ? <> · aktualizacja <time dateTime={a.updated}>{fmt(a.updated)}</time></> : null}</p>
        <p className="lead">{a.lead}</p>
        <figure className="article-fig">
          <Image src={img.src} alt={img.alt} width={img.w} height={img.h} sizes="(max-width: 860px) 100vw, 820px" priority />
          <figcaption>{img.caption}</figcaption>
        </figure>
        {a.body.map((b, i) => "h" in b ? <h2 key={i}>{b.h}</h2> : "p" in b ? <p key={i}>{b.p}</p> : "img" in b ? (
          <figure key={i} className={`article-fig${b.img.h > b.img.w ? " tall" : ""}`}>
            <Image src={b.img.src} alt={b.img.alt} width={b.img.w} height={b.img.h} sizes="(max-width: 860px) 100vw, 820px" />
            <figcaption>{b.img.caption}</figcaption>
          </figure>
        ) : <ul key={i}>{b.list.map((li) => <li key={li}>{li}</li>)}</ul>)}
        <div className="article-cta">
          {a.event ? <Link href={`/${a.event}`} className="btn">{a.cta ?? `Koncert – ${a.city}: bilety i plan sali`}</Link> : <>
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
