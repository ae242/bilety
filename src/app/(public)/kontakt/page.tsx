import { SHOP_DOMAIN } from "@/lib/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { env } from "@/lib/env";
import { CONTACT, MAILING, contactAddress, mapsUrl } from "@/lib/contact";
import { breadcrumbs, jsonLdScript, organization, site } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Kontakt – Fandango Polska, Wrocław" },
  description: `Kontakt z organizatorem koncertów i sprzedawcą biletów: ${CONTACT.name}, ${contactAddress}, e-mail ${CONTACT.email}.`,
  alternates: { canonical: "/kontakt" },
};

export default function Kontakt() {
  const org = env.organizer();
  const graph = [organization(), breadcrumbs([{ name: "Strona główna", url: `${site()}/` }, { name: "Kontakt", url: `${site()}/kontakt` }])];
  return (
    <main className="wrap prose">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <h1>Kontakt</h1>
      <p>Organizatorem koncertów i sprzedawcą biletów na {SHOP_DOMAIN} jest {CONTACT.name}.</p>
      <h2>{CONTACT.name}</h2>
      <p>
        <a href={mapsUrl} target="_blank" rel="noreferrer">{CONTACT.street}<br />{CONTACT.postalCode} {CONTACT.city}</a><br />
        e-mail: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
      </p>
      <p><b>Adres do korespondencji</b><br />{CONTACT.name}<br />{MAILING.street}<br />{MAILING.postalCode} {MAILING.city}</p>
      {!org.details.startsWith("[") && <p className="muted">{org.details}</p>}
      <h2>W czym pomożemy</h2>
      <ul>
        <li>pytania o bilety i zamówienia, ponowne wysłanie biletu,</li>
        <li>zwroty i reklamacje,</li>
        <li>zamówienia grupowe, dla szkół i firm,</li>
        <li>współpraca i media – zobacz też stronę <Link href="/dla-mediow">Dla mediów</Link>.</li>
      </ul>
      <p>Pisząc w sprawie zamówienia, podaj jego numer z e-maila z biletami.</p>
    </main>
  );
}
