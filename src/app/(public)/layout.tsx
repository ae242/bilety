import { MERGED, NAV, ticketsAnchor } from "@/lib/domain";
import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import AbTracker from "@/components/AbTracker";
import Analytics, { ConsentLink } from "@/components/Analytics";
import { env } from "@/lib/env";
import { CONTACT, mailingAddress } from "@/lib/contact";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const org = env.organizer();
  return (
    <>
      <Analytics />
      <AbTracker />
      <a className="skip" href="#tresc">Przejdź do treści</a>
      <header className="site-top">
        <div className="site-top-in">
          <Link href="/" className="brand-row" aria-label="Fandango Polska – strona główna">
            <Image className="brand-logo" src="/img/fandango-logo-kolor.png" alt="" width={400} height={400} sizes="48px" priority />
            <span className="brand"><span>Fandango</span><small>Polska</small></span>
          </Link>
          <nav className="site-nav" aria-label="Sekcje">
            {MERGED ? NAV.map(([href, label]) => <a key={href} href={href}>{label}</a>) : <>
            <Link href={ticketsAnchor("koncerty")}>Koncerty</Link>
            <Link href={ticketsAnchor("o-artyscie")}>O artyście</Link>
            <Link href={ticketsAnchor("muzyka")}>Muzyka</Link>
            <Link href={ticketsAnchor("inne-koncerty")}>Inne koncerty</Link>
            <Link href="/aktualnosci">Aktualności</Link>
            <Link href="/plyty">Płyty</Link>
            <Link href={ticketsAnchor("faq")}>Pytania</Link>
            <a href="https://elfandango.pl/">Fandango Polska</a>
            </>}
          </nav>
          <div className="site-actions">
            <ThemeToggle />
            <Link href={ticketsAnchor("koncerty")} className="btn sm">Bilety</Link>
          </div>
        </div>
      </header>
      <div id="tresc">{children}</div>
      <footer className="site-foot">
        <div className="site-foot-in">
          <div>
            <div className="brand"><span>Fandango</span><small>Polska</small></div>
            <p>Oficjalna sprzedaż biletów na koncerty Jessego Cooka w Polsce: Wrocław (NFM) i Warszawa (Filharmonia Narodowa), a także na inne koncerty organizatora.</p>
          </div>
          <div>
            <b>Organizator</b>
            <span className="org-logo" role="img" aria-label="Fandango – logo organizatora">
              <Image src="/img/fandango-logo-kolor.png" alt="" width={400} height={400} sizes="96px" />
            </span>
            <p>{org.name}<br />{CONTACT.street}, {CONTACT.postalCode} {CONTACT.city}<br />Do korespondencji: {mailingAddress}<br /><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><br /><span className="small">{org.details}</span></p>
          </div>
          <div>
            <b>Informacje</b>
            <ul className="foot-links">
              <li><Link href="/wesprzyj">Wesprzyj nas</Link></li>
              <li><a href="/statut-fandango-polska.pdf">Statut (PDF)</a></li>
              <li><Link href="/regulamin">Regulamin sprzedaży</Link></li>
              <li><Link href="/polityka-prywatnosci">Polityka prywatności</Link></li>
              <li><Link href="/zwroty-plyt">Zwroty płyt CD</Link></li>
              <li><Link href={ticketsAnchor("faq")}>Najczęstsze pytania</Link></li>
              <li><Link href={ticketsAnchor("inne-koncerty")}>Inne koncerty</Link></li>
              <li><Link href="/aktualnosci">Aktualności</Link></li>
              <li><Link href="/plyty">Płyty CD</Link></li>
              <li><Link href="/dla-mediow">Dla mediów</Link></li>
              <li><Link href="/o-nas">O nas</Link></li>
              <li><Link href="/kontakt">Kontakt</Link></li>
              <li><a href={MERGED ? "/" : "https://elfandango.pl/"}>elfandango.pl – Fandango Polska</a></li>
              <li><a href="/rss.xml">RSS</a></li>
              <li><ConsentLink /></li>
            </ul>
          </div>
        </div>
        <p className="site-foot-note">Zdjęcia: materiały prasowe artystów.</p>
      </footer>
    </>
  );
}
