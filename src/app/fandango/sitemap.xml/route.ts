import { liveArticles } from "@/lib/articles";
import { EDITIONS } from "@/lib/festival-editions";

export const revalidate = 300;

/** Mapa strony elfandango.pl: strona główna, aktualności i artykuły, których wersja kanoniczna jest na elfandango.pl. */
export async function GET() {
  const now = new Date().toISOString().slice(0, 10);
  const arts = (await liveArticles("fandango"));
  const url = (loc: string, lastmod: string, freq: string, pr: string) => `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>${freq}</changefreq><priority>${pr}</priority></url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    url("https://elfandango.pl/", now, "daily", "1.0"),
    url("https://elfandango.pl/aktualnosci", now, "daily", "0.8"),
    url("https://elfandango.pl/festiwal", now, "monthly", "0.8"),
    ...EDITIONS.map((e) => url(`https://elfandango.pl/festiwal/${e.slug}`, now, "monthly", "0.6")),
    ...arts.map((a) => url(`https://elfandango.pl/aktualnosci/${a.slug}`, a.updated ?? a.published, "weekly", "0.7")),
  ].join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
