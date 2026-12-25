import { FD_ARTICLES } from "@/lib/domain";
import type { Metadata } from "next";
import Image from "next/image";
import { liveArticles } from "@/lib/articles";
import { articleImage } from "@/lib/news";
import { FD_SITE, LINK } from "@/lib/fandango";
import { TZ } from "@/lib/format";
import FdShell from "@/components/fandango/FdShell";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Aktualności – Fandango Polska: koncerty, flamenco, gitara" },
  description: "Wywiady, zapowiedzi i poradniki o koncertach Fandango Polska we Wrocławiu i Warszawie: Jesse Cook, Piotr Restecki, flamenco.",
  alternates: { canonical: `${FD_SITE}/aktualnosci`, types: { "application/rss+xml": [{ url: "https://elfandango.pl/rss.xml", title: "Fandango Polska – aktualności" }] } },
};
const day = (s: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(s));

export default async function FdNews() {
  const list = await liveArticles(FD_ARTICLES);
  return (
    <FdShell>
      <section className="fd-sec">
        <div className="fd-wrap">
          <header className="fd-sec-h">
            <p className="fd-kicker">Aktualności</p>
            <h1 className="fd-h1">Z <em>bliska</em></h1>
            <p className="fd-muted">Rozmowy, historie artystów i poradniki przed koncertami.</p>
          </header>
          {list.length === 0 && <p className="fd-muted">Pierwsze artykuły pojawią się tu już wkrótce.</p>}
          <ul className="fd-news-list">
            {list.map((a) => {
              const img = articleImage(a);
              return (
                <li key={a.slug}>
                  <a href={`${LINK.fd}/aktualnosci/${a.slug}`}>
                    <Image src={img.src} alt={img.alt} width={img.w} height={img.h} sizes="(max-width: 700px) 100vw, 380px" />
                    <small>{a.section} · {day(a.published)}</small>
                    <b>{a.title}</b>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </FdShell>
  );
}
