import { SHOP_DOMAIN } from "@/lib/domain";
import type { ShopDisc, ShopSet } from "@/components/ShopCart";
import type { ShipOption } from "@/components/DeliveryFields";

/** Czas dostawy w dniach roboczych: nadanie do 3 dni (tak obiecujemy po zakupie) i 1–2 dni przewozu, razem 1–5 jak w Merchant Center. */
const deliveryTime = {
  "@type": "ShippingDeliveryTime",
  handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 3, unitCode: "DAY" },
  transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2, unitCode: "DAY" },
};

/** Dane płyt dla wyszukiwarek i asystentów AI: schema.org, FAQ i plik produktowy. Tylko fakty widoczne na stronie. */
export type SeoDisc = ShopDisc & { genre: string[]; awards?: string[]; publisher?: string; story?: ({ p: string } | { list: string[] })[] };

export const discUrl = (site: string, d: Pick<SeoDisc, "path">) => `${site}/plyty/${d.path}`;
export const discName = (d: Pick<SeoDisc, "artist" | "title">) => `${d.artist} – ${d.title}`;
const money = (g: number) => (g / 100).toFixed(2);
const zl = (g: number) => `${(g / 100).toLocaleString("pl-PL", { minimumFractionDigits: g % 100 ? 2 : 0, maximumFractionDigits: 2 })} zł`;

export function discGraph(site: string, d: SeoDisc, shipping: ShipOption[]) {
  const url = discUrl(site, d);
  return {
    "@type": ["Product", "MusicAlbum"],
    "@id": `${url}#plyta`,
    url,
    name: discName(d),
    ...(d.path === "los-duendes-mezalians" ? { alternateName: "Los Duendes – Misalliance" } : {}),
    description: d.about,
    category: "Muzyka > Płyty CD > Flamenco",
    sku: d.slug,
    brand: { "@type": "Brand", name: d.publisher ?? d.artist },
    ...(d.publisher ? { publisher: { "@type": "Organization", name: d.publisher } } : {}),
    byArtist: { "@type": "MusicGroup", name: d.artist },
    genre: d.genre,
    ...(d.awards ? { award: d.awards } : {}),
    ...(d.year ? { datePublished: d.year } : {}),
    image: `${site}${d.cover}`,
    albumProductionType: d.slug === "mix-flamenco" ? "https://schema.org/CompilationAlbum" : "https://schema.org/StudioAlbum",
    albumReleaseType: "https://schema.org/AlbumRelease",
    numTracks: d.tracks.length,
    track: d.tracks.map((t, i) => ({
      "@type": "MusicRecording", position: i + 1, name: t.title,
      ...(t.preview ? { audio: { "@type": "AudioObject", name: `${t.title} – fragment 30 s`, contentUrl: `${site}${t.preview}`, encodingFormat: "audio/mpeg", duration: "PT30S" } } : {}),
    })),
    additionalProperty: { "@type": "PropertyValue", name: "Nośnik", value: "CD" },
    ...(d.available ? { offers: {
      "@type": "Offer", url, priceCurrency: "PLN", price: money(d.price_grosze),
      availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", seller: { "@id": `${site}/#organizer` },
      shippingDetails: shipping.map((s) => ({ "@type": "OfferShippingDetails", shippingLabel: s.name, shippingRate: { "@type": "MonetaryAmount", value: money(s.price_grosze), currency: "PLN" }, shippingDestination: { "@type": "DefinedRegion", addressCountry: "PL" }, deliveryTime })),
      hasMerchantReturnPolicy: { "@type": "MerchantReturnPolicy", applicableCountry: "PL", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 14, returnMethod: "https://schema.org/ReturnByMail", returnFees: "https://schema.org/ReturnFeesCustomerResponsibility", merchantReturnLink: `${site}/zwroty-plyt` },
    } } : {}),
  };
}

export function discFaq(discs: SeoDisc[], shipping: ShipOption[], bundle: ShopSet | null): { q: string; a: string }[] {
  const on = discs.filter((d) => d.available);
  const previews = discs.map((d) => `„${d.title}”: ${d.tracks.filter((t) => t.preview).length} z ${d.tracks.length}`).join(", ");
  return [
    ...discs.map((d) => ({ q: `Gdzie kupić płytę CD ${discName(d)}?`, a: `Na ${SHOP_DOMAIN}/plyty/${d.path}, u organizatora Fandango Polska z Wrocławia.${d.available ? ` Płyta kosztuje ${zl(d.price_grosze)} i jest dostępna.` : " Płyta nie jest teraz dostępna."}` })),
    ...(on.length && shipping.length ? [{ q: "Ile kosztuje dostawa płyty?", a: `${shipping.map((s) => `${s.name}: ${zl(s.price_grosze)}`).join(", ")}. Wysyłka na terenie Polski.${bundle ? ` Obie płyty w zestawie kosztują ${zl(bundle.price_grosze)}, a dostawę płacisz raz.` : ""}` }] : []),
    { q: "Czy mogę posłuchać płyty przed zakupem?", a: `Tak, na stronie płyty są 30-sekundowe fragmenty. Liczba utworów z odsłuchem – ${previews}.` },
    { q: "Jak zapłacić i czy mogę zwrócić płytę?", a: `Płatność online: BLIK, przelew, karta, Apple Pay lub Google Pay, paragon przychodzi e-mailem. Od umowy możesz odstąpić w ciągu 14 dni od otrzymania paczki, z wyjątkiem płyty, której fabryczne opakowanie zostało otwarte. Koszt odesłania ponosi kupujący. Zasady: ${SHOP_DOMAIN}/zwroty-plyt.` },
  ];
}

const xml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** Plik produktowy RSS 2.0 (format Google Merchant Center). */
export function discFeed(site: string, discs: SeoDisc[], shipping: ShipOption[]): string {
  const items = discs.filter((d) => d.available).map((d) => `  <item>
    <g:id>${xml(d.slug)}</g:id>
    <g:title>${xml(`${discName(d)} (CD)`)}</g:title>
    <g:description>${xml(d.about)}</g:description>
    <g:link>${xml(discUrl(site, d))}</g:link>
    <g:image_link>${xml(`${site}${d.cover}`)}</g:image_link>
    <g:price>${money(d.price_grosze)} PLN</g:price>
    <g:availability>in_stock</g:availability>
    <g:condition>new</g:condition>
    <g:brand>${xml(d.publisher ?? d.artist)}</g:brand>
    <g:identifier_exists>no</g:identifier_exists>
    <g:google_product_category>Media &gt; Music &amp; Sound Recordings &gt; Music CDs</g:google_product_category>
${shipping.map((s) => `    <g:shipping><g:country>PL</g:country><g:service>${xml(s.name)}</g:service><g:price>${money(s.price_grosze)} PLN</g:price></g:shipping>`).join("\n")}
  </item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
  <title>Płyty CD – Fandango Polska</title>
  <link>${xml(site)}/plyty</link>
  <description>Płyty flamenco sprzedawane przez Fandango Polska</description>
${items.join("\n")}
</channel></rss>
`;
}
