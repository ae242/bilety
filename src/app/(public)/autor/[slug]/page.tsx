import { SHOP_ARTICLES } from "@/lib/domain";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {articleAuthor} from "@/lib/news";
import { liveArticles } from "@/lib/articles";

import { PEOPLE } from "@/lib/org";
import { breadcrumbs, jsonLdScript, organization, person, site } from "@/lib/seo";
import { TZ } from "@/lib/format";

export const dynamicParams = false;
export const revalidate = 300;
export function generateStaticParams() { return ["katarzyna-krzysztyniak", "borja-soto"].map((slug) => ({ slug })); }

const day = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = PEOPLE[(await params).slug];
  if (!p) return {};
  return { title: { absolute: `${p.name} – ${p.member === false ? p.role.toLowerCase() : "autorka"} | Fandango Polska` }, ...(p.noindex ? { robots: { index: false, follow: true } } : {}), description: p.short, alternates: { canonical: `/autor/${p.slug}` }, openGraph: { type: "profile", title: p.name, description: p.short, url: `/autor/${p.slug}` } };
}

export default async function Autor({ params }: { params: Promise<{ slug: string }> }) {
  const p = PEOPLE[(await params).slug];
  if (!p) notFound();
  const arts = (await liveArticles(SHOP_ARTICLES)).filter((a) => articleAuthor(a) === p.slug);
  const graph = [
    organization(), person(p),
    { "@type": "ProfilePage", "@id": `${site()}/autor/${p.slug}#page`, url: `${site()}/autor/${p.slug}`, name: p.name, inLanguage: "pl-PL", mainEntity: { "@id": `${site()}/autor/${p.slug}#person` } },
    breadcrumbs([{ name: "Strona główna", url: `${site()}/` }, { name: "O nas", url: `${site()}/o-nas` }, { name: p.name, url: `${site()}/autor/${p.slug}` }]),
  ];
  return (
    <main className="wrap prose">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <nav className="crumbs2" aria-label="Ścieżka"><Link href="/o-nas">O nas</Link> / {p.name}</nav>
      <div className="author-head">
        {p.image && <figure><Image src={p.image.src} alt={p.image.alt} width={p.image.w} height={p.image.h} sizes="200px" priority /><figcaption>{p.image.credit}</figcaption></figure>}
        <div>
          <h1>{p.name}</h1>
          <p className="lead">{p.jobTitle}</p>
        </div>
      </div>
      {p.bio.map((b) => <p key={b}>{b}</p>)}
      {p.roles && <><h2>Funkcje</h2><ul>{p.roles.map((r) => <li key={r.org}><b>{r.title}</b> – {r.org} (od {r.since})</li>)}</ul></>}
      {p.experience && <><h2>Doświadczenie – wybrane projekty</h2><ul>{p.experience.map((x) => <li key={x.title}><b>{x.title}</b>{x.years ? ` (${x.years})` : ""}. {x.text}</li>)}</ul></>}
      {p.education && <><h2>Wykształcenie</h2><ul>{p.education.map((x) => <li key={x}>{x}</li>)}</ul></>}
      {(p.email || p.phone) && <p>Kontakt dla mediów: {p.email && <a href={`mailto:${p.email}`}>{p.email}</a>}{p.email && p.phone ? " · " : ""}{p.phone && <a href={`tel:${p.phone.replace(/\s/g, "")}`}>{p.phone}</a>}</p>}
      {p.gallery && <><h2>Zdjęcia</h2><div className="author-gallery">{p.gallery.map((g) => <figure key={g.src}><Image src={g.src} alt={g.alt} width={g.w} height={g.h} sizes="(max-width: 700px) 92vw, 700px" /><figcaption>{g.caption}</figcaption></figure>)}</div></>}
      {arts.length > 0 && <><h2>Artykuły</h2>
      <ul className="more-list">
        {arts.map((a) => <li key={a.slug}><Link href={`/aktualnosci/${a.slug}`}>{a.title}</Link> <span className="muted small">· {day(a.published)}</span></li>)}
      </ul></>}
    </main>
  );
}
