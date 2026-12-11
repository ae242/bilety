import { articleImage } from "@/lib/news";
import { liveArticles } from "@/lib/articles";
import { BILETY, FD_SITE } from "@/lib/fandango";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** Mapa witryny Google News dla elfandango.pl. */
export const revalidate = 300;

export async function GET() {
  const urls = (await liveArticles("fandango")).map((a) => `<url>
<loc>${FD_SITE}/aktualnosci/${a.slug}</loc>
<news:news>
<news:publication><news:name>Fandango Polska</news:name><news:language>pl</news:language></news:publication>
<news:publication_date>${a.published}</news:publication_date>
<news:title>${esc(a.title)}</news:title>
</news:news>
<image:image><image:loc>${BILETY}${articleImage(a).src}</image:loc></image:image>
</url>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}
