import { SHOP_DOMAIN } from "@/lib/domain";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CONTACT, contactAddress, mailingAddress } from "@/lib/contact";
import { HISTORY, ORG_FACTS, ORG_SAME_AS, PARTNERS, PEOPLE } from "@/lib/org";
import { breadcrumbs, jsonLdScript, organization, person, site } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "O nas – Fandango Polska, organizator koncertów" },
  description: "Fandango Polska z Wrocławia: Festiwal Flamenco Miasto Krasnali, cykl Wieczory Flamenco, koncerty w NFM, a w 2027 roku Jesse Cook we Wrocławiu i Warszawie. Historia, zespół, kontakt.",
  alternates: { canonical: "/o-nas" },
};

const social = (u: string) => (u.includes("facebook") ? "Facebook" : u.includes("instagram") ? "Instagram" : "elfandango.pl");

export default function ONas() {
  const kasia = PEOPLE["katarzyna-krzysztyniak"];
  const borja = PEOPLE["borja-soto"];
  const graph = [
    organization(), person(kasia),
    { "@type": "AboutPage", "@id": `${site()}/o-nas#page`, url: `${site()}/o-nas`, name: "O nas – Fandango Polska", inLanguage: "pl-PL", about: { "@id": `${site()}/#organizer` }, mainEntity: { "@id": `${site()}/#organizer` } },
    breadcrumbs([{ name: "Strona główna", url: `${site()}/` }, { name: "O nas", url: `${site()}/o-nas` }]),
  ];
  return (
    <main className="wrap prose">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <Image src="/img/fandango-logo-kolor.png" alt="Logo Fandango Polska" width={400} height={400} sizes="120px" style={{ width: 120, height: "auto", marginTop: 8 }} />
      <h1>O nas</h1>
      <p className="lead">Fandango Polska to wrocławska organizacja kulturalna, która od 2021 roku przybliża publiczności flamenco i kulturę krajów hiszpańskojęzycznych, a dziś organizuje także koncerty gwiazd muzyki gitarowej z całego świata.</p>
      <p>{ORG_FACTS.mission} Organizujemy Festiwal Flamenco Miasto Krasnali (Ciudad de Duendes), comiesięczny cykl Wieczory Flamenco, warsztaty dla dzieci i dorosłych oraz koncerty w najważniejszych salach Wrocławia – w tym w Narodowym Forum Muzyki. Współorganizowaliśmy już koncert Jessego Cooka w NFM, na który przyszło około 1200 osób.</p>
      <p>Na {SHOP_DOMAIN} sprzedajemy bilety na nasze koncerty bezpośrednio, bez pośredników: jesteśmy jednocześnie organizatorem i sprzedawcą.</p>

      <h2>Co zrobiliśmy</h2>
      <ol className="org-history">
        {HISTORY.map((h) => <li key={h.year + h.title}><b>{h.year} · {h.title}</b><br />{h.text}</li>)}
      </ol>

      <h2>Zespół</h2>
      <h3><Link href={`/autor/${kasia.slug}`}>{kasia.name}</Link></h3>
      <p><i>{kasia.jobTitle}.</i> {kasia.bio[0]}</p>
      {/* data-nosnippet: Google nie pokazuje tego bloku w opisach wyników; strona profilu ma noindex */}
      <div data-nosnippet="">
        <h3><Link href={`/autor/${borja.slug}`} rel="nofollow">{borja.name}</Link></h3>
        <p><i>{borja.jobTitle}.</i> {borja.bio[0]}</p>
      </div>

      <h2>Wsparcie i współpraca</h2>
      <p>Nasze wydarzenia wspierali i współtworzyli m.in.: {PARTNERS.join(", ")}.</p>

      <p><Link href="/wesprzyj">Wesprzyj nas</Link> · <a href="/statut-fandango-polska.pdf">Statut Fandango Polska (PDF)</a></p>

      <h2>Dane organizatora</h2>
      <p>
        {CONTACT.name}<br />{contactAddress}<br />
        Do korespondencji: {mailingAddress}<br />
        KRS {ORG_FACTS.krs}<br />
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
      </p>
      <p>Znajdziesz nas też na: {ORG_SAME_AS.map((u, i) => <span key={u}>{i ? ", " : ""}<a href={u} target="_blank" rel="noreferrer me">{social(u)}</a></span>)}. Pełne dane kontaktowe: <Link href="/kontakt">Kontakt</Link>.</p>
    </main>
  );
}
