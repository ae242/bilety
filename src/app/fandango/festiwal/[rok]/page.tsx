import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { FD_SITE } from "@/lib/fandango";
import { EDITIONS, edition, ytId } from "@/lib/festival-editions";
import FdShell from "@/components/fandango/FdShell";
import Gallery from "@/components/fandango/Gallery";
import Motion from "@/components/fandango/Motion";
import EditionCard from "@/components/fandango/EditionCard";

export const dynamicParams = false;
export function generateStaticParams() { return EDITIONS.map((e) => ({ rok: e.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ rok: string }> }): Promise<Metadata> {
  const e = edition((await params).rok);
  if (!e) return {};
  return {
    title: { absolute: `${e.n} Festiwalu Flamenco Miasto Krasnali (${e.year}) – program i zdjęcia | Fandango Polska` },
    description: e.lead,
    alternates: { canonical: `${FD_SITE}/festiwal/${e.slug}` },
    openGraph: { images: [`${FD_SITE}${e.hero.src}`] },
  };
}

const KIND: Record<string, string> = { koncert: "Koncert", "finał": "Finał", inauguracja: "Inauguracja", warsztaty: "Warsztaty", targi: "Targi" };

export default async function EditionPage({ params }: { params: Promise<{ rok: string }> }) {
  const e = edition((await params).rok);
  if (!e) notFound();
  const others = EDITIONS.filter((x) => x.slug !== e.slug);
  const ld = {
    "@context": "https://schema.org", "@type": "Festival", name: `${e.n} Festiwalu Flamenco Miasto Krasnali`, url: `${FD_SITE}/festiwal/${e.slug}`,
    description: e.lead, image: `${FD_SITE}${e.hero.src}`, eventStatus: "https://schema.org/EventScheduled", location: { "@type": "Place", name: "Wrocław", address: "Wrocław, Polska" },
    organizer: { "@type": "Organization", name: "Fandango Polska", url: FD_SITE },
    superEvent: { "@type": "EventSeries", name: "Festiwal Flamenco Miasto Krasnali", url: `${FD_SITE}/festiwal` },
  };
  return (
    <FdShell>
      <Motion />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="fd-ed-hero">
        <Image src={e.hero.src} alt={e.hero.alt} fill priority sizes="100vw" />
        <div className="fd-wrap">
          <p className="fd-kicker"><a href={`${FD_SITE}/festiwal`}>Festiwal Miasto Krasnali</a> · {e.n}</p>
          <h1 className="fd-h1">{e.year}</h1>
          <p className="fd-ed-dates">{e.dates}{e.motto ? ` · „${e.motto}”` : ""}</p>
          <small className="fd-ed-credit">{e.hero.credit}</small>
        </div>
      </section>

      <section className="fd-sec">
        <div className="fd-wrap">
          <div className="fd-fest-intro">
            <div><p className="fd-ed-lead">{e.lead}</p>{e.intro.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}</div>
            <ul className="fd-fest-stats">{e.stats.map((s) => <li key={s.label}><b>{s.n}</b><span>{s.label}</span></li>)}</ul>
          </div>

          <h2 className="fd-h3">Program</h2>
          <ol className="fd-ed-prog">
            {e.program.map((p) => (
              <li key={p.date + p.title} className={p.kind === "finał" || p.kind === "inauguracja" ? "hi" : undefined}>
                <span className="d">{p.date}{p.time ? <small>{p.time}</small> : null}</span>
                <span className="b"><small>{KIND[p.kind]} · {p.place}</small><b>{p.title}</b>{p.who && <em>{p.who}</em>}{p.text && <span>{p.text}</span>}</span>
              </li>
            ))}
          </ol>
          {e.workshops && <><h2 className="fd-h3">Warsztaty i wydarzenia towarzyszące</h2><ul className="fd-ed-ws">{e.workshops.map((w) => <li key={w}>{w}</li>)}</ul></>}

          <h2 className="fd-h3">Zdjęcia</h2>
          {e.gallery.length > 0 ? <Gallery shots={e.gallery} /> : null}
          {e.galleryNote && <p className="fd-muted">{e.galleryNote}</p>}
          {e.links?.map((l) => <p key={l.url}><a className="fd-ed-link" href={l.url} target="_blank" rel="noreferrer">{l.title} ↗</a></p>)}

          {e.videos && e.videos.length > 0 && (
            <>
              <h2 className="fd-h3">Wideo</h2>
              <div className="fd-videos">
                {e.videos.map((v) => { const id = ytId(v.url); return (
                  <a key={v.url} className="fd-video" href={v.url} target="_blank" rel="noreferrer">
                    <span className="fd-video-img">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {id && <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />}
                      <span className="fd-play"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
                    </span>
                    <b>{v.title}</b><small>YouTube ↗</small>
                  </a>
                ); })}
              </div>
            </>
          )}

          {e.press && <p className="fd-muted">{e.press}</p>}
          <p className="fd-muted small fd-ed-sup">{e.support} Organizator: Fandango Polska.</p>

          <h2 className="fd-h3">Inne edycje</h2>
          <ol className="fd-ed-list sm">{others.map((x) => <li key={x.slug}><EditionCard e={x} /></li>)}</ol>
        </div>
      </section>
    </FdShell>
  );
}
