import { articleImage } from "@/lib/news";
import { liveArticles } from "@/lib/articles";
import { BILETY, FD_SITE } from "@/lib/fandango";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** RSS elfandango.pl (Google Discover używa kanału do funkcji „Obserwuj”). */
export const revalidate = 300;

export async function GET() {
  const list = await liveArticles("fandango");
  const items = list.map((a) => `<item>
<title>${esc(a.title)}</title>
<link>${FD_SITE}/aktualnosci/${a.slug}</link>
<guid isPermaLink="true">${FD_SITE}/aktualnosci/${a.slug}</guid>
<pubDate>${new Date(a.published).toUTCString()}</pubDate>
<category>${esc(a.section)}</category>
<description>${esc(a.lead)}</description>
<enclosure url="${BILETY}${articleImage(a).src}" type="image/jpeg" length="0"/>
</item>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Fandango Polska – aktualności</title>
<link>${FD_SITE}/aktualnosci</link>
<atom:link href="${FD_SITE}/rss.xml" rel="self" type="application/rss+xml"/>
<description>Flamenco, gitara i muzyka świata we Wrocławiu: rozmowy, historie artystów i poradniki przed koncertami.</description>
<language>pl</language>
<lastBuildDate>${new Date(list[0]?.published ?? Date.now()).toUTCString()}</lastBuildDate>
${items}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}
