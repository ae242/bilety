import { FD_ARTICLES, MERGED } from "@/lib/domain";
import { articleStatus } from "@/lib/article-status";
import TicketStatus from "@/components/news/TicketStatus";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { liveArticle, liveArticles } from "@/lib/articles";
import { articleImage, articleUrl, TEAM } from "@/lib/news";
import { BILETY, FD_SITE, LINK } from "@/lib/fandango";
import { PEOPLE } from "@/lib/org";
import { TZ } from "@/lib/format";
import { breadcrumbs, jsonLdScript, newsArticle, site } from "@/lib/seo";
import ArticleBody from "@/components/news/ArticleBody";
import FdShell from "@/components/fandango/FdShell";

export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await liveArticle((await params).slug);
  if (!a) return {};
  const img = articleImage(a);
  return {
    title: { absolute: `${a.seoTitle ?? a.title} – Fandango Polska` },
    description: a.lead.slice(0, 160),
    alternates: { canonical: articleUrl(a, site()), ...{ types: { "application/rss+xml": [{ url: "https://elfandango.pl/rss.xml", title: "Fandango Polska – aktualności" }] } } },
    openGraph: { type: "article", locale: "pl_PL", title: a.title, description: a.lead, url: articleUrl(a, site()), publishedTime: a.published, images: [{ url: `${BILETY}${img.src}`, width: img.w, height: img.h, alt: img.alt }] },
    twitter: { card: "summary_large_image", title: a.title, description: a.lead, images: [`${BILETY}${img.src}`] },
    robots: { "max-image-preview": "large", "max-snippet": -1 },
  };
}

const fmt = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default async function FdArticle({ params }: { params: Promise<{ slug: string }> }) {
  const a = await liveArticle((await params).slug);
  if (!a) notFound();
  if (!MERGED && a.home !== "fandango") permanentRedirect(articleUrl(a, site()));
  const events = MERGED ? (await articleStatus(a)).events : [];
  const author = PEOPLE[a.author ?? "katarzyna-krzysztyniak"];
  const more = (await liveArticles(FD_ARTICLES)).filter((x) => x.slug !== a.slug).slice(0, 3);
  const ctas = a.ctaLinks ?? (a.event ? [{ href: `/${a.event}`, label: a.cta ?? "Bilety" }] : [{ href: "/jesse-cook-wroclaw-2027", label: "Jesse Cook – Wrocław 28.11" }, { href: "/jesse-cook-warszawa-2027", label: "Jesse Cook – Warszawa 1.12" }]);
  return (
    <FdShell>
      {<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript([newsArticle(a), breadcrumbs([{ name: "Fandango Polska", url: `${FD_SITE}/` }, { name: "Aktualności", url: `${FD_SITE}/aktualnosci` }, { name: a.title, url: articleUrl(a, site()) }])]) }} />}
      <article className="fd-wrap fd-article article">
        <p className="fd-kicker"><a href={`${LINK.fd}/aktualnosci`}>Aktualności</a> · {a.section}{a.city ? ` · ${a.city}` : ""}</p>
        <h1>{a.title}</h1>
        <p className="fd-muted small">{author ? <>Autor: {author.name} · </> : a.author === TEAM ? <>Zespół Fandango Polska · </> : null}<time dateTime={a.published}>{fmt(a.published)}</time></p>
        <TicketStatus events={events} />
        <p className="fd-lead">{a.lead}</p>
        <ArticleBody a={a} />
        <div className="fd-row" style={{ marginTop: 28 }}>
          {ctas.map((l) => <a key={l.href} className="fd-btn" href={`${LINK.shop}${l.href}`}>{l.label} →</a>)}
        </div>
      </article>
      {more.length > 0 && (
        <aside className="fd-wrap fd-article" aria-label="Więcej artykułów">
          <h2 className="fd-h3">Czytaj także</h2>
          <ul className="fd-more">{more.map((m) => <li key={m.slug}><a href={`${LINK.fd}/aktualnosci/${m.slug}`}>{m.title}</a></li>)}</ul>
        </aside>
      )}
    </FdShell>
  );
}
