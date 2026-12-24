import { site } from "@/lib/seo";
import { shopData } from "@/lib/shop-data";
import { discFeed } from "@/lib/shop-seo";

export const revalidate = 300;

export async function GET() {
  const { discs, shipping } = await shopData();
  return new Response(discFeed(site(), discs, shipping), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
