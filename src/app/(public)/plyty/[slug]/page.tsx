import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbs, faqPage, jsonLdScript, organization, site } from "@/lib/seo";
import { shopData } from "@/lib/shop-data";
import { discFaq, discGraph, discName, discUrl } from "@/lib/shop-seo";
import ShopCart from "@/components/ShopCart";
import ShopFaq from "@/components/ShopFaq";

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };

const find = async (path: string) => {
  const data = await shopData();
  return { ...data, disc: data.discs.find((d) => d.path === path) };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { disc } = await find((await params).slug);
  if (!disc) return {};
  const title = `${discName(disc)} – płyta CD flamenco | Fandango Polska`;
  return {
    title: { absolute: title }, description: disc.about,
    alternates: { canonical: `/plyty/${disc.path}` },
    openGraph: { title, description: disc.about, url: `/plyty/${disc.path}`, images: [disc.cover] },
  };
}

export default async function Plyta({ params }: Props) {
  const { disc, shipping } = await find((await params).slug);
  if (!disc) notFound();
  const faq = discFaq([disc], shipping, null);
  const graph = [
    organization(),
    breadcrumbs([{ name: "Strona główna", url: `${site()}/` }, { name: "Płyty", url: `${site()}/plyty` }, { name: disc.title, url: discUrl(site(), disc) }]),
    discGraph(site(), disc, shipping),
    faqPage(faq),
  ];
  return (
    <main className="wrap shop">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(graph) }} />
      <p className="muted"><Link href="/plyty">← Wszystkie płyty i zestaw</Link></p>
      <ShopCart discs={[disc]} bundle={null} shipping={shipping} single />
      <section className="shop-faq"><h2>O płycie</h2>{disc.story ? disc.story.map((b, i) => "p" in b ? <p key={i}>{b.p}</p> : <ul key={i}>{b.list.map((li) => <li key={li}>{li}</li>)}</ul>) : <p>{disc.about}</p>}</section>
      <ShopFaq items={faq} />
    </main>
  );
}
