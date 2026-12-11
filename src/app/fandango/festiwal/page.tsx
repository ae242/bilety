import type { Metadata } from "next";
import { FD_SITE } from "@/lib/fandango";
import { EDITIONS } from "@/lib/festival-editions";
import FdShell from "@/components/fandango/FdShell";
import EditionCard from "@/components/fandango/EditionCard";

export const metadata: Metadata = {
  title: { absolute: "Festiwal Flamenco Miasto Krasnali – wszystkie edycje | Fandango Polska" },
  description: "Archiwum Festiwalu Flamenco Miasto Krasnali (Ciudad de Duendes) we Wrocławiu: program, artyści, zdjęcia i wideo z edycji 2023–2026.",
  alternates: { canonical: `${FD_SITE}/festiwal` },
  openGraph: { images: [`${FD_SITE}${EDITIONS[1].hero.src}`] },
};

export default function FestivalArchive() {
  const ld = {
    "@context": "https://schema.org", "@type": "EventSeries", name: "Festiwal Flamenco Miasto Krasnali", alternateName: "Ciudad de Duendes",
    url: `${FD_SITE}/festiwal`, location: { "@type": "City", name: "Wrocław" },
    organizer: { "@type": "Organization", name: "Fandango Polska", url: FD_SITE },
    subEvent: EDITIONS.map((e) => ({ "@type": "Festival", name: `${e.n} Festiwalu Flamenco Miasto Krasnali`, url: `${FD_SITE}/festiwal/${e.slug}` })),
  };
  return (
    <FdShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="fd-sec">
        <div className="fd-wrap">
          <header className="fd-sec-h">
            <p className="fd-kicker">Ciudad de Duendes · od 2023</p>
            <h1 className="fd-h1">Festiwal <em>Miasto Krasnali</em></h1>
            <p>Wrocław to miasto krasnali, a we flamenco <i>duende</i> to coś więcej niż skrzat – to tajemnicza siła, która sprawia, że muzyka i taniec chwytają za serce. Stąd nazwa festiwalu, który od 2023 roku co jesień sprowadza do Wrocławia artystów flamenco z Hiszpanii, Polski i całego świata.</p>
          </header>
          <ol className="fd-ed-list">
            {EDITIONS.map((e) => <li key={e.slug}><EditionCard e={e} /></li>)}
          </ol>
        </div>
      </section>
    </FdShell>
  );
}
