import type { Metadata } from "next";
import { DISCS, shippingMethods, shopProducts } from "@/lib/shop";
import { breadcrumbs, jsonLdScript, organization, site } from "@/lib/seo";
import ShopCart, { type ShopDisc } from "@/components/ShopCart";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Płyty: Flamenko Bueno i Los Duendes „Mezalians” | Fandango Polska" },
  description: "Płyty CD od Fandango Polska: składanka Flamenko Bueno (Paco de Lucía, Tomatito, José Mercé i inni) i album Los Duendes „Mezalians” (Misalliance). Posłuchaj fragmentów i zamów z dostawą do Paczkomatu albo kurierem.",
  alternates: { canonical: "/plyty" },
};

export default async function Plyty() {
  const [all, shipping] = await Promise.all([shopProducts(true), shippingMethods()]);
  const discs: ShopDisc[] = all.filter((p) => DISCS[p.slug]).map((p) => ({
    slug: p.slug, title: p.title, artist: p.artist, description: p.description, price_grosze: p.price_grosze,
    available: p.active && (p.stock == null || p.stock > 0) && shipping.length > 0, soldOut: p.active && p.stock === 0, ...DISCS[p.slug],
  }));
  const minShip = Math.min(...shipping.map((s) => s.price_grosze));
  const graph = [
    organization(),
    breadcrumbs([{ name: "Strona główna", url: `${site()}/` }, { name: "Płyty", url: `${site()}/plyty` }]),
    ...discs.map((d) => ({
      "@type": ["Product", "MusicAlbum"],
      "@id": `${site()}/plyty#${d.slug}`,
      name: `${d.artist} – ${d.title}`,
      description: d.description ?? undefined,
      byArtist: { "@type": "MusicGroup", name: d.artist },
      ...(d.year ? { datePublished: d.year } : {}),
      ...(d.cover ? { image: `${site()}${d.cover}` } : {}),
      albumProductionType: d.slug === "mix-flamenco" ? "https://schema.org/CompilationAlbum" : "https://schema.org/StudioAlbum",
      numTracks: d.tracks.length > 1 ? d.tracks.length : undefined,
      track: d.tracks.length > 1 ? d.tracks.map((t, i) => ({ "@type": "MusicRecording", position: i + 1, name: t.title })) : undefined,
      brand: { "@type": "Brand", name: "Fandango Polska" },
      ...(d.available ? { offers: {
        "@type": "Offer", url: `${site()}/plyty#${d.slug}`, priceCurrency: "PLN", price: (d.price_grosze / 100).toFixed(2),
        availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", seller: { "@id": `${site()}/#organizer` },
        shippingDetails: { "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: (minShip / 100).toFixed(2), currency: "PLN" }, shippingDestination: { "@type": "DefinedRegion", addressCountry: "PL" } },
        hasMerchantReturnPolicy: { "@type": "MerchantReturnPolicy", applicableCountry: "PL", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 14, returnMethod: "https://schema.org/ReturnByMail" },
      } } : {}),
    })),
  ];
  return (
    <main className="wrap shop">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <header className="shop-h">
        <p className="kicker">Fandango Polska · płyty CD</p>
        <h1>Flamenco do słuchania w domu</h1>
        <p className="lead">Dwie płyty od organizatorów Festiwalu Flamenco Miasto Krasnali. Posłuchaj fragmentów – przycisk ▶ na płycie albo przy utworze – i zamów z dostawą do Paczkomatu InPost ({(shipping.find((s) => s.code === "paczkomat")?.price_grosze ?? 0) / 100} zł) albo kurierem ({((shipping.find((s) => s.code === "kurier")?.price_grosze ?? 0) / 100).toFixed(2).replace(".", ",")} zł).</p>
      </header>
      <ShopCart discs={discs} shipping={shipping.map((s) => ({ code: s.code, name: s.name, price_grosze: s.price_grosze }))} />
    </main>
  );
}
