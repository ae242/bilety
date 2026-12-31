import type { Metadata } from "next";
import FdShell from "@/components/fandango/FdShell";
import DonationDialog from "@/components/fandango/DonationDialog";
import CopyButton from "@/components/fandango/CopyButton";
import { formatAccount } from "@/lib/bank";
import { CONTACT, contactAddress } from "@/lib/contact";
import { FD_SITE } from "@/lib/fandango";
import { bankAccount, DONATION_KEY } from "@/lib/group";

export const metadata: Metadata = {
  title: { absolute: "Wesprzyj Fandango: 1,5% podatku, FaniMani, darowizna | Fandango Polska" },
  description: "Wesprzyj Fandango Polska: przekaż 1,5% podatku (KRS 0000270261, cel Fandango 12060), rób zakupy przez FaniMani.pl albo wpłać darowiznę.",
  alternates: { canonical: `${FD_SITE}/wesprzyj` },
};

/** Numer konta do darowizn wpisuje administrator w panelu – odświeżamy stronę co 5 minut. */
export const revalidate = 300;

export default async function Wesprzyj() {
  // brak bazy (np. lokalny build) nie może wywrócić strony
  const account = await bankAccount(DONATION_KEY).catch(() => null);
  const number = account ? formatAccount(account) : null;
  return (
    <FdShell>
      <div className="fd-sup">
        <section className="fd-wrap fd-sup-hero">
          <div>
            <p className="fd-kicker">Fandango Polska</p>
            <h1 className="fd-h1">Wesprzyj <em>Fandango</em></h1>
            <p className="fd-lead">Fandango Polska to stowarzyszenie z Wrocławia. Propagujemy kulturę oraz edukację kulturalną i artystyczną, zwłaszcza związaną z krajami hiszpańskojęzycznymi, i łączymy artystów z tych krajów z artystami z Polski.</p>
            <div className="fd-row">
              <DonationDialog />
              <a className="fd-btn ghost" href="#procent">Przekaż 1,5% podatku</a>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/festiwal/2026-puro-manton.jpg" alt="Koncert flamenco Fandango Polska we Wrocławiu" />
        </section>

        <nav className="fd-wrap fd-sup-ways" aria-label="Trzy sposoby pomocy">
          <p>Możesz nam pomóc na trzy sposoby:</p>
          <ul>
            <li><a href="#procent"><span>1</span><b>Przekaż 1,5% podatku</b><small>Przy rozliczaniu PIT. Nic Cię to nie kosztuje.</small></a></li>
            <li><a href="#fanimani"><span>2</span><b>Rób zakupy przez FaniMani.pl</b><small>Płacisz tyle co zwykle, a część wartości zakupów trafia do nas.</small></a></li>
            <li><a href="#darowizna"><span>3</span><b>Wpłać darowiznę</b><small>W dowolnym momencie. Możesz ją odliczyć w rocznym zeznaniu.</small></a></li>
          </ul>
        </nav>

        <section id="procent" className="fd-wrap fd-sup-block">
          <div className="fd-sup-side">
            <p className="fd-kicker">Sposób 1</p>
            <h2>Przekaż 1,5% podatku</h2>
            <dl className="fd-sup-data">
              <div><dt>KRS</dt><dd>0000270261</dd><CopyButton value="0000270261" what="numer KRS" /></div>
              <div><dt>Cel szczegółowy</dt><dd>Fandango 12060</dd><CopyButton value="Fandango 12060" what="cel szczegółowy" /></div>
            </dl>
          </div>
          <div>
            <ol className="fd-sup-steps">
              <li>Wypełnij roczne zeznanie PIT: w usłudze Twój e-PIT, w programie do rozliczeń albo na papierze.</li>
              <li>W części o przekazaniu 1,5% podatku organizacji pożytku publicznego (OPP) wpisz numer KRS <b>0000270261</b>.</li>
              <li>W polu „Cel szczegółowy” wpisz <b>Fandango 12060</b>.</li>
              <li>Wyślij zeznanie do 30 kwietnia. Pieniądze przekaże urząd skarbowy, nie musisz robić przelewu.</li>
            </ol>
            <p className="fd-sup-note"><b>Pamiętaj o celu szczegółowym.</b> Podany KRS należy do Fundacji Studenckiej „Młodzi-Młodym”, która zbiera dla nas 1,5%, dlatego w formularzu może pojawić się jej nazwa. Dopisek „Fandango 12060” wskazuje, że Twoje 1,5% jest dla nas.</p>
            <details><summary>Korzystasz z usługi Twój e-PIT?</summary><p>Sprawdź, jaka organizacja jest w niej wpisana. System może podpowiedzieć tę z poprzedniego roku. Jeśli to nie my, zmień KRS i cel szczegółowy.</p></details>
            <details><summary>Rozlicza Cię księgowa, pracodawca lub ktoś bliski?</summary><p>Przekaż tej osobie KRS i cel szczegółowy.</p></details>
            <details><summary>Jesteś na emeryturze lub rencie i nie składasz PIT-u?</summary><p>Złóż w urzędzie skarbowym krótki formularz PIT-OP z tymi samymi danymi.</p></details>
          </div>
        </section>

        <section id="fanimani" className="fd-wrap fd-sup-block">
          <div className="fd-sup-side">
            <p className="fd-kicker">Sposób 2</p>
            <h2>Rób zakupy przez FaniMani.pl</h2>
            <p>Sklepy współpracujące z FaniMani przekazują procent wartości Twoich zakupów wybranej organizacji. Ty nie dopłacasz ani złotówki.</p>
            <a className="fd-btn" href="https://fanimani.pl/fandango/" target="_blank" rel="noreferrer">Nasz profil w FaniMani <span aria-hidden="true">↗</span></a>
          </div>
          <div>
            <ol className="fd-sup-steps">
              <li>Zanim zaczniesz zakupy, wejdź na nasz profil: <a href="https://fanimani.pl/fandango/" target="_blank" rel="noreferrer">fanimani.pl/fandango</a>.</li>
              <li>Przejdź do listy sklepów i wybierz ten, w którym chcesz coś kupić.</li>
              <li>Sprawdź, czy wspieraną organizacją jest <b>Fandango Polska</b>.</li>
              <li>Przejdź do sklepu z linku na FaniMani i zrób zakupy tak jak zawsze.</li>
            </ol>
            <p className="fd-sup-note"><b>Kupujesz online często?</b> Z naszego profilu zainstaluj bezpłatną Przypominajkę FaniMani w przeglądarce albo aplikację w telefonie. Przypominajka podpowie Ci na stronie sklepu partnerskiego, że możesz nas wesprzeć.</p>
          </div>
        </section>

        <section id="darowizna" className="fd-wrap fd-sup-block">
          <div className="fd-sup-side">
            <p className="fd-kicker">Sposób 3</p>
            <h2>Wpłać darowiznę</h2>
            <p>Kwotę wybierasz Ty, a każda wpłata pomaga nam działać.</p>
          </div>
          <div>
            <div className="fd-sup-pay">
              <div className="fd-sup-card">
                <h3>Online</h3>
                <p>10, 20, 30, 40, 50, 100 zł albo dowolna kwota.</p>
                <DonationDialog label="Wpłać darowiznę online" />
              </div>
              {number && (
                <div className="fd-sup-card">
                  <h3>Przelewem</h3>
                  <dl className="fd-sup-data">
                    <div><dt>Odbiorca</dt><dd>{CONTACT.name}</dd></div>
                    <div><dt>Numer konta</dt><dd>{number}</dd><CopyButton value={number} what="numer konta" /></div>
                    <div><dt>Tytuł przelewu</dt><dd>darowizna na cele statutowe</dd><CopyButton value="darowizna na cele statutowe" what="tytuł przelewu" /></div>
                  </dl>
                </div>
              )}
            </div>
            <details><summary>Jak odliczyć darowiznę</summary>
              <ol>
                <li>Zachowaj potwierdzenie przelewu.</li>
                <li>W zeznaniu za rok, w którym wpłacasz darowiznę, wypełnij załącznik PIT/O i podaj w nim kwotę oraz nasze dane: {CONTACT.name}, {contactAddress}, NIP 8992899337.</li>
                <li>Dołącz PIT/O do swojego zeznania PIT-37, PIT-36 lub PIT-28.</li>
              </ol>
              <p>Darowiznę odejmujesz od dochodu (a przy ryczałcie od przychodu), czyli od kwoty, od której liczony jest podatek. Odliczysz łącznie do 6% dochodu lub przychodu w danym roku. Z ulgi skorzystasz, jeśli rozliczasz się według skali podatkowej lub ryczałtem. Nie obejmuje ona dochodów opodatkowanych podatkiem liniowym.</p>
            </details>
            <details><summary>Wpłacasz jako spółka?</summary><p>Podatnicy CIT mogą odliczyć darowizny do 10% dochodu.</p></details>
            <p className="fd-sup-note"><b>Darowizna to nie to samo co 1,5%.</b> Możesz skorzystać z obu form w tym samym roku.</p>
          </div>
        </section>

        <section className="fd-wrap fd-sup-goals">
          <h2>Na co przeznaczamy Twoje wsparcie</h2>
          <p>Wspierasz naszą działalność statutową. Zgodnie ze statutem:</p>
          <ul>
            <li>organizujemy koncerty, spektakle, pokazy, festiwale, imprezy plenerowe, konkursy, wystawy, warsztaty, kursy, wykłady i konferencje;</li>
            <li>prowadzimy edukację artystyczną i kulturalną, a także arteterapię i zajęcia umuzykalniające;</li>
            <li>promujemy kulturę krajów hiszpańskojęzycznych w Polsce i kulturę polską w tych krajach;</li>
            <li>rozwijamy partnerstwa między artystami z Polski i z krajów hiszpańskojęzycznych: organizujemy rezydencje artystyczne, wymiany, trasy koncertowe i wspólne produkcje;</li>
            <li>fundujemy nagrody i stypendia;</li>
            <li>wspieramy wydawanie płyt, teledysków, nut, książek i czasopism oraz prowadzimy własną działalność produkcyjną i wydawniczą;</li>
            <li>gromadzimy i upowszechniamy materiały o kulturze krajów hiszpańskojęzycznych i Polski;</li>
            <li>współpracujemy ze stowarzyszeniami, mediami, wydawnictwami i instytucjami kultury w kraju i za granicą;</li>
            <li>planujemy i organizujemy projekty dla osób, które najbardziej potrzebują wsparcia, w tym dzieci i młodzieży, studentów, seniorów, osób z niepełnosprawnościami, przewlekle chorych, bezrobotnych, w trudnej sytuacji materialnej i dotkniętych uzależnieniem, a także dla Polonii;</li>
            <li>promujemy i organizujemy wolontariat.</li>
          </ul>
          <div className="fd-row">
            <a className="fd-btn ghost" href="/statut-fandango-polska.pdf">Statut Fandango Polska (PDF)</a>
          </div>
        </section>

        <section className="fd-wrap fd-sup-thanks">
          <p>Dziękujemy, że jesteś z nami!</p>
          <DonationDialog />
        </section>
      </div>
    </FdShell>
  );
}
