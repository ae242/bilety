import Image from "next/image";
import { BILETY, FD_GTM, FD_SITE } from "@/lib/fandango";
import Analytics, { ConsentLink } from "@/components/Analytics";
import ThemeSwitch, { fdThemeInit } from "./ThemeSwitch";

/** Nagłówek i stopka podstron elfandango.pl (aktualności). */
export default function FdShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="fd fd-a fd-shell">
      <script dangerouslySetInnerHTML={{ __html: fdThemeInit }} />
      <Analytics policyHref={`${BILETY}/polityka-prywatnosci`} gtmId={FD_GTM} />
      <a className="skip" href="#fd-main">Przejdź do treści</a>
      <header className="fd-top">
        <div className="fd-top-in">
          <a href={`${FD_SITE}/`} className="fd-brand" aria-label="Fandango Polska – strona główna">
            <Image src="/img/fandango-logo-kolor.png" alt="" width={400} height={400} sizes="44px" priority className="fd-logo" />
            <span>Fandango<small>Polska</small></span>
          </a>
          <nav className="fd-nav fd-nav-sub" aria-label="Strona">
            <a href={`${FD_SITE}/#kalendarz`}>Kalendarz</a>
            <a href={`${FD_SITE}/#festiwal`}>Festiwal</a>
            <a href={`${FD_SITE}/aktualnosci`}>Aktualności</a>
            <a href={`${FD_SITE}/#kontakt`}>Kontakt</a>
          </nav>
          <div className="fd-top-act">
            <ThemeSwitch initial="dark" />
            <a className="fd-btn sm" href={BILETY}>Bilety</a>
          </div>
        </div>
      </header>
      <main id="fd-main">{children}</main>
      <footer className="fd-foot">
        <div className="fd-wrap fd-foot-in">
          <span>© {new Date().getFullYear()} Fandango Polska</span>
          <nav aria-label="Dokumenty">
            <a href={`${BILETY}/regulamin`}>Regulamin sprzedaży</a>
            <a href={`${BILETY}/polityka-prywatnosci`}>Polityka prywatności</a>
            <ConsentLink />
            <a href={BILETY}>bilety.elfandango.pl</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
