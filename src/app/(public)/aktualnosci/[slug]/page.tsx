import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES, articleAuthor, articleBySlug, articleImage, articlesSorted, type Article } from "@/lib/news";
import { getEvent, getEvents, infoChangedAt, salesStatus, type EventFull } from "@/lib/data";
import { CONCERTS } from "@/lib/concerts";
import { PEOPLE } from "@/lib/org";
import { breadcrumbs, jsonLdScript, newsArticle, organization, site } from "@/lib/seo";
import { TZ, zl } from "@/lib/format";

export const dynamicParams = false;
export const revalidate = 300;

/** Wydarzenia, których dotyczy artykuł, i data ostatniej zmiany ważnej dla czytelnika (artykuł albo sprzedaż/ceny). */
async function live(a: Article): Promise<{ events: EventFull[]; modified?: string }> {
  let events: EventFull[] = [];
  try { events = a.event ? [await getEvent(a.event)].filter((e): e is EventFull => !!e) : await getEvents(); } catch { events = []; }
  const times = [a.updated, ...events.map(infoChangedAt)].filter((x): x is string => !!x).map((x) => new Date(x).getTime());
  const max = times.length ? Math.max(...times) : 0;
  return { events, modified: max > new Date(a.published).getTime() ? new Date(max).toISOString() : undefined };
}
const evName = (e: EventFull) => (CONCERTS[e.slug] ? `${CONCERTS[e.slug].artistShort} – ${e.venue.city}` : `Jesse Cook – ${e.venue.city}`);
const priceLine = (e: EventFull) => {
  const c = e.categories.filter((x) => x.price_grosze > 0);
  if (!e.show_prices || !c.length) return "";
  const lo = Math.min(...c.map((x) => x.price_grosze)), hi = Math.max(...c.map((x) => x.price_grosze));
  const red = e.reduced_enabled ? c.find((x) => x.reduced_price_grosze != null)?.reduced_price_grosze : undefined;
  return ` · ${lo === hi ? zl(lo) : `${zl(lo)}–${zl(hi)}`}${red != null ? `, ulgowy ${zl(red)}` : ""}`;
};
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
    authors: [{ name: PEOPLE[articleAuthor(a)].name, url: `/autor/${articleAuthor(a)}` }],
    openGraph: { type: "article", locale: "pl_PL", title: a.title, description: a.lead, url: `/aktualnosci/${a.slug}`, publishedTime: a.published, modifiedTime: (await live(a)).modified ?? a.published, authors: [`/autor/${articleAuthor(a)}`], section: a.section, tags: a.keywords, images: [{ url: articleImage(a).src, width: articleImage(a).w, height: articleImage(a).h, alt: articleImage(a).alt }] },
    twitter: { card: "summary_large_image", title: a.title, description: a.lead, images: [articleImage(a).src] },
    robots: { "max-image-preview": "large", "max-snippet": -1 },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleBySlug((await params).slug);
  if (!a) notFound();
  const img = articleImage(a);
  const more = articlesSorted().filter((x) => x.slug !== a.slug).slice(0, 3);
  const { events, modified } = await live(a);
  const author = PEOPLE[articleAuthor(a)];
  const graph = [organization(), newsArticle(a, modified), breadcrumbs([{ name: "Jesse Cook w Polsce 2027", url: `${site()}/` }, { name: "Aktualności", url: `${site()}/aktualnosci` }, { name: a.title, url: `${site()}/aktualnosci/${a.slug}` }])];
  return (
    <main className="sec">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <article className="wrap article">
        <nav className="crumbs2" aria-label="Ścieżka"><Link href="/">Jesse Cook w Polsce</Link> / <Link href="/aktualnosci">Aktualności</Link></nav>
        <p className="eyebrow">{a.section}{a.city ? ` · ${a.city}` : ""}</p>
        <h1 className="article-h">{a.title}</h1>
        <p className="news-meta">
          Autor: <Link href={`/autor/${author.slug}`} rel="author">{author.name}</Link>, {author.role.charAt(0).toLowerCase() + author.role.slice(1)}<br />
          Opublikowano <time dateTime={a.published}>{fmt(a.published)}</time>{modified ? <> · Zaktualizowano <time dateTime={modified}>{fmt(modified)}</time></> : null}
        </p>
        {events.length > 0 && (
          <div className="article-status" role="note">
            <b>Bilety – stan na dziś</b>
            <ul>{events.map((e) => <li key={e.slug}><Link href={`/${e.slug}`}>{evName(e)}</Link>: {salesStatus(e)}{priceLine(e)}</li>)}</ul>
          </div>
        )}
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
