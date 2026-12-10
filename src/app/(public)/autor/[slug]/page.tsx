import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articleAuthor, articlesSorted } from "@/lib/news";
import { PEOPLE } from "@/lib/org";
import { breadcrumbs, jsonLdScript, organization, person, site } from "@/lib/seo";
import { TZ } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() { return ["katarzyna-krzysztyniak"].map((slug) => ({ slug })); }

const day = (iso: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = PEOPLE[(await params).slug];
  if (!p) return {};
  return { title: { absolute: `${p.name} – autorka | Bilety El Fandango` }, description: p.short, alternates: { canonical: `/autor/${p.slug}` }, openGraph: { type: "profile", title: p.name, description: p.short, url: `/autor/${p.slug}` } };
}

export default async function Autor({ params }: { params: Promise<{ slug: string }> }) {
  const p = PEOPLE[(await params).slug];
  if (!p) notFound();
  const arts = articlesSorted().filter((a) => articleAuthor(a) === p.slug);
  const graph = [
    organization(), person(p),
    { "@type": "ProfilePage", "@id": `${site()}/autor/${p.slug}#page`, url: `${site()}/autor/${p.slug}`, name: p.name, inLanguage: "pl-PL", mainEntity: { "@id": `${site()}/autor/${p.slug}#person` } },
    breadcrumbs([{ name: "Strona główna", url: `${site()}/` }, { name: "O nas", url: `${site()}/o-nas` }, { name: p.name, url: `${site()}/autor/${p.slug}` }]),
  ];
  return (
    <main className="wrap prose">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <nav className="crumbs2" aria-label="Ścieżka"><Link href="/o-nas">O nas</Link> / {p.name}</nav>
      <h1>{p.name}</h1>
      <p className="lead">{p.jobTitle}</p>
      {p.bio.map((b) => <p key={b}>{b}</p>)}
      {(p.email || p.phone) && <p>Kontakt dla mediów: {p.email && <a href={`mailto:${p.email}`}>{p.email}</a>}{p.email && p.phone ? " · " : ""}{p.phone && <a href={`tel:${p.phone.replace(/\s/g, "")}`}>{p.phone}</a>}</p>}
      <h2>Artykuły</h2>
      <ul className="more-list">
        {arts.map((a) => <li key={a.slug}><Link href={`/aktualnosci/${a.slug}`}>{a.title}</Link> <span className="muted small">· {day(a.published)}</span></li>)}
      </ul>
    </main>
  );
}
