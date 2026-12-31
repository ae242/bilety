import Link from "next/link";
import { MERGED, NAV } from "@/lib/domain";
import Image from "next/image";
import { FD_GTM, LINK } from "@/lib/fandango";
import Analytics, { ConsentLink } from "@/components/Analytics";
import { DonationPopup } from "./DonationDialog";
import ThemeToggle from "@/components/ThemeToggle";

/** Nagłówek i stopka podstron elfandango.pl (aktualności). */
export default function FdShell({ children, popup = true }: { children: React.ReactNode; popup?: boolean }) {
  return (
    <div className="fd fd-a fd-shell">
      <Analytics policyHref={`${LINK.shop}/polityka-prywatnosci`} gtmId={FD_GTM} />
      <a className="skip" href="#fd-main">Przejdź do treści</a>
      {popup && <DonationPopup />}
      <header className="fd-top">
        <div className="fd-top-in">
          <a href={`${LINK.fd}/`} className="fd-brand" aria-label="Fandango Polska – strona główna">
            <Image src="/img/fandango-logo-kolor.png" alt="" width={400} height={400} sizes="44px" priority className="fd-logo" />
            <span>Fandango<small>Polska</small></span>
          </a>
          <nav className="fd-nav fd-nav-sub" aria-label="Strona">
            {MERGED ? NAV.map(([href, label]) => <a key={href} href={href}>{label}</a>) : <>
            <a href={`${LINK.fd}/#kalendarz`}>Kalendarz</a>
            <a href={`${LINK.fd}/festiwal`}>Festiwal</a>
            <a href={`${LINK.fd}/aktualnosci`}>Aktualności</a>
            <a href={`${LINK.fd}/#kontakt`}>Kontakt</a>
            </>}
          </nav>
          <div className="fd-top-act">
            <ThemeToggle />
            <a className="fd-btn sm" href={LINK.tickets}>Bilety</a>
          </div>
        </div>
      </header>
      <main id="fd-main">{children}</main>
      <footer className="fd-foot">
        <div className="fd-wrap fd-foot-in">
          <span>© {new Date().getFullYear()} Fandango Polska</span>
          <nav aria-label="Dokumenty">
            <Link href="/wesprzyj">Wesprzyj nas</Link>
            <a href="/statut-fandango-polska.pdf">Statut (PDF)</a>
            <a href={`${LINK.shop}/regulamin`}>Regulamin sprzedaży</a>
            <a href={`${LINK.shop}/polityka-prywatnosci`}>Polityka prywatności</a>
            <ConsentLink />
            {!MERGED && <a href={LINK.tickets}>bilety.elfandango.pl</a>}
          </nav>
        </div>
      </footer>
    </div>
  );
}
