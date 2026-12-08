import type { MetadataRoute } from "next";
import { getEvents } from "@/lib/data";
import { articlesSorted } from "@/lib/news";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const events = await getEvents();
  const now = new Date();
  const img = [`${site}/img/jesse-cook-1x1.jpg`];
  const news = articlesSorted();
  return [
    { url: `${site}/`, lastModified: now, changeFrequency: "daily", priority: 1, images: img },
    ...events.map((e) => ({ url: `${site}/${e.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9, images: img })),
    { url: `${site}/aktualnosci`, lastModified: news[0] ? new Date(news[0].published) : now, changeFrequency: "daily", priority: 0.7 },
    ...news.map((a) => ({ url: `${site}/aktualnosci/${a.slug}`, lastModified: new Date(a.updated ?? a.published), changeFrequency: "weekly" as const, priority: 0.7, images: [`${site}/img/jesse-cook-16x9.jpg`] })),
    { url: `${site}/dla-mediow`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${site}/regulamin`, changeFrequency: "monthly", priority: 0.2 },
    { url: `${site}/polityka-prywatnosci`, changeFrequency: "monthly", priority: 0.2 },
  ];
}
