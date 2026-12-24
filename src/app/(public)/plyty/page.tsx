import type { Metadata } from "next";
import { breadcrumbs, faqPage, jsonLdScript, organization, site } from "@/lib/seo";
import { shopData } from "@/lib/shop-data";
import { discFaq, discGraph, discUrl } from "@/lib/shop-seo";
import ShopCart from "@/components/ShopCart";
import ShopFaq from "@/components/ShopFaq";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Płyty flamenco CD: Flamenko Bueno i Los Duendes „Mezalians” | Fandango Polska" },
  description: "Płyty CD z muzyką flamenco: składanka Flamenko Bueno (Paco de Lucía, Tomatito, José Mercé i inni) i album Los Duendes „Mezalians” (Misalliance). Posłuchaj fragmentów i zamów z dostawą do Paczkomatu albo kurierem.",
  alternates: { canonical: "/plyty" },
  openGraph: { title: "Płyty flamenco: Flamenko Bueno i Los Duendes „Mezalians”", url: "/plyty", images: ["/covers/flamenko-bueno.jpg", "/covers/los-duendes-mezalians.jpg"] },
};

export default async function Plyty() {
  const { discs, shipping, set } = await shopData();
  const faq = discFaq(discs, shipping, set);
  const graph = [
    organization(),
    breadcrumbs([{ name: "Strona główna", url: `${site()}/` }, { name: "Płyty", url: `${site()}/plyty` }]),
    { "@type": "ItemList", name: "Płyty CD z muzyką flamenco", itemListElement: discs.map((d, i) => ({ "@type": "ListItem", position: i + 1, url: discUrl(site(), d) })) },
    ...discs.map((d) => discGraph(site(), d, shipping)),
    faqPage(faq),
  ];
  return (
    <main className="wrap shop">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <ShopCart discs={discs} bundle={set} shipping={shipping} />
      <ShopFaq items={faq} />
    </main>
  );
}
