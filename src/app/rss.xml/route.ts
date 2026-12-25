import { SHOP_ARTICLES } from "@/lib/domain";
import {articleImage} from "@/lib/news";
import { liveArticles } from "@/lib/articles";

import { site } from "@/lib/seo";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** RSS 2.0 – dla redakcji, portali miejskich i czytników. */
export const revalidate = 300;

export async function GET() {
  const s = site();
  const items = (await liveArticles(SHOP_ARTICLES)).map((a) => `<item>
<title>${esc(a.title)}</title>
<link>${s}/aktualnosci/${a.slug}</link>
<guid isPermaLink="true">${s}/aktualnosci/${a.slug}</guid>
<pubDate>${new Date(a.published).toUTCString()}</pubDate>
<category>${esc(a.section)}</category>
<description>${esc(a.lead)}</description>
<enclosure url="${s}${articleImage(a).src}" type="image/jpeg" length="0"/>
</item>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Bilety El Fandango – aktualności</title>
<link>${s}/aktualnosci</link>
<atom:link href="${s}/rss.xml" rel="self" type="application/rss+xml"/>
<description>Zapowiedzi, rozmowy i poradniki przed koncertami Fandango Polska we Wrocławiu i Warszawie.</description>
<language>pl</language>
<lastBuildDate>${new Date((await liveArticles(SHOP_ARTICLES))[0]?.published ?? Date.now()).toUTCString()}</lastBuildDate>
${items}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
