import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const disallow = ["/api/", "/zamowienie/", "/plyty/zamowienie/", "/skaner", "/admin"];
  // Wyszukiwarki i asystenci AI mogą czytać stronę, opis wydarzeń i /llms.txt.
  return {
    rules: [
      { userAgent: "*", allow: ["/", "/llms.txt"], disallow },
      { userAgent: ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended"], allow: ["/", "/llms.txt"], disallow },
    ],
    sitemap: [`${site}/sitemap.xml`, `${site}/news-sitemap.xml`],
  };
}
