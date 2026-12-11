"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
import Link from "next/link";

export const GTM_ID = "GTM-PCP98LZS";
const KEY = "consent-analytics";

/** Jak oficjalny gtag(): wkłada do dataLayer obiekt arguments (tego wymaga Consent Mode). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  const w = window as unknown as { dataLayer: unknown[] };
  w.dataLayer = w.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments);
}

/** Zdarzenie do GTM / GA4 (dataLayer). */
export function dl(event: string, params: Record<string, unknown> = {}) {
  try {
    const w = window as unknown as { dataLayer: unknown[] };
    w.dataLayer = w.dataLayer || [];
    if ("ecommerce" in params) w.dataLayer.push({ ecommerce: null });
    w.dataLayer.push({ event, ...params });
  } catch {}
}

/**
 * Google Tag Manager z Google Consent Mode v2: domyślnie analityka i reklamy są wyłączone,
 * po zgodzie użytkownika – włączane. Wybór zapamiętywany w przeglądarce.
 */
export default function Analytics({ policyHref = "/polityka-prywatnosci", gtmId = GTM_ID }: { policyHref?: string; gtmId?: string }) {
  // Baner renderuje się zawsze; html[data-consent] (skrypt w <head> layoutu) ukrywa go, gdy wybór jest zapisany.
  // „open” wymusza pokazanie po kliknięciu „Ustawienia cookies”.
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    const open = () => setAsk(true);
    window.addEventListener("open-consent", open);
    return () => window.removeEventListener("open-consent", open);
  }, []);

  function decide(granted: boolean) {
    const v = granted ? "granted" : "denied";
    gtag("consent", "update", { analytics_storage: v, ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    try { localStorage.setItem(KEY, v); } catch {}
    document.documentElement.dataset.consent = "1";
    dl(granted ? "consent_granted" : "consent_denied");
    setAsk(false);
  }

  const init = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
var c=null;try{c=localStorage.getItem("${KEY}")}catch(e){}
gtag("consent","default",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",wait_for_update:500});
if(c==="granted")gtag("consent","update",{analytics_storage:"granted"});
try{var ab=document.documentElement.dataset.ab,th=document.documentElement.dataset.theme;dataLayer.push({site_theme:th||null,ab_variant:ab||null});}catch(e){}
dataLayer.push({"gtm.start":new Date().getTime(),event:"gtm.js"});`;

  return (
    <>
      <Script id="gtm-consent" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: init }} />
      <Script id="gtm" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`} />
      <noscript><iframe src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="GTM" /></noscript>
      {(
        <div className={`consent${ask ? " open" : ""}`} role="dialog" aria-live="polite" aria-label="Zgoda na pliki cookie">
          <p><b>Twoja prywatność.</b> Pliki cookie niezbędne zapewniają działanie strony i sprzedaży biletów. Za Twoją zgodą używamy też plików cookie Google Analytics do statystyk ruchu – bez reklam. Strona działa tak samo bez zgody, a decyzję zmienisz w „Ustawieniach cookies” w stopce. <Link href={policyHref}>Polityka prywatności</Link></p>
          <div className="row">
            <button className="btn sm ghost" onClick={() => decide(false)}>Odrzucam statystyki</button>
            <button className="btn sm" onClick={() => decide(true)}>Akceptuję statystyki</button>
          </div>
        </div>
      )}
    </>
  );
}

/** Link „Ustawienia cookies” w stopce – ponownie otwiera baner. */
export function ConsentLink() {
  return <button type="button" className="linkbtn" onClick={() => window.dispatchEvent(new Event("open-consent"))}>Ustawienia cookies</button>;
}
