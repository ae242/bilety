/** robots.txt domeny elfandango.pl (middleware przepisuje /robots.txt na tę trasę). */
export function GET() {
  const body = ["User-agent: *", "Allow: /", "Disallow: /wersja-b", "", "Sitemap: https://elfandango.pl/sitemap.xml", "Sitemap: https://elfandango.pl/news-sitemap.xml", ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
