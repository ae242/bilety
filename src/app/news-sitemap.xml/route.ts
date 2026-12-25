import { SHOP_ARTICLES } from "@/lib/domain";
import {articleImage} from "@/lib/news";
import { liveArticles } from "@/lib/articles";

import { site } from "@/lib/seo";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** Mapa witryny Google News (artykuły z ostatnich 2 dni są w niej brane pod uwagę przez Google). */
export const revalidate = 300;

export async function GET() {
  const s = site();
  const urls = (await liveArticles(SHOP_ARTICLES)).map((a) => `<url>
<loc>${s}/aktualnosci/${a.slug}</loc>
<news:news>
<news:publication><news:name>Bilety El Fandango</news:name><news:language>pl</news:language></news:publication>
<news:publication_date>${a.published}</news:publication_date>
<news:title>${esc(a.title)}</news:title>
</news:news>
<image:image><image:loc>${s}${articleImage(a).src}</image:loc></image:image>
</url>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=1800" } });
}
