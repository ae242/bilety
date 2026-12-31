import { EDITIONS } from "@/lib/festival-editions";
import { MERGED, SHOP_ARTICLES, TICKETS_HOME } from "@/lib/domain";
import type { MetadataRoute } from "next";
import { getEvents, getOtherEvents } from "@/lib/data";
import { CONCERTS } from "@/lib/concerts";
import { liveArticles } from "@/lib/articles";
import { DISCS } from "@/lib/shop";


export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const [events, others] = await Promise.all([getEvents(), getOtherEvents().catch(() => [])]);
  const now = new Date();
  const img = [`${site}/img/jesse-cook-1x1.jpg`];
  const news = (await liveArticles(SHOP_ARTICLES));
  return [
    { url: `${site}${TICKETS_HOME}`, lastModified: now, changeFrequency: "daily", priority: MERGED ? 0.9 : 1, images: img },
    ...(MERGED ? [
      { url: `${site}/`, lastModified: now, changeFrequency: "daily" as const, priority: 1 },
      { url: `${site}/festiwal`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
      ...EDITIONS.map((e) => ({ url: `${site}/festiwal/${e.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ] : []),
    ...events.map((e) => ({ url: `${site}/${e.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9, images: img })),
    ...others.filter((o) => CONCERTS[o.slug]).map((o) => {
      const c = CONCERTS[o.slug];
      return { url: `${site}/${o.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8, images: [c.square, c.hero.src, ...c.gallery.map((g) => g.src)].map((i) => `${site}${i}`) };
    }),
    { url: `${site}/aktualnosci`, lastModified: news[0] ? new Date(news[0].published) : now, changeFrequency: "daily", priority: 0.7 },
    ...news.map((a) => ({ url: `${site}/aktualnosci/${a.slug}`, lastModified: new Date(a.updated ?? a.published), changeFrequency: "weekly" as const, priority: 0.7, images: [`${site}/img/jesse-cook-16x9.jpg`] })),
    { url: `${site}/plyty`, lastModified: now, changeFrequency: "weekly", priority: 0.7, images: Object.values(DISCS).map((d) => `${site}${d.cover}`) },
    ...Object.values(DISCS).map((d) => ({ url: `${site}/plyty/${d.path}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7, images: [`${site}${d.cover}`] })),
    { url: `${site}/dla-mediow`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${site}/o-nas`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site}/autor/katarzyna-krzysztyniak`, lastModified: news[0] ? new Date(news[0].published) : now, changeFrequency: "weekly", priority: 0.4 },
    { url: `${site}/wesprzyj`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site}/kontakt`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${site}/zwroty-plyt`, changeFrequency: "monthly", priority: 0.2 },
    { url: `${site}/regulamin`, changeFrequency: "monthly", priority: 0.2 },
    { url: `${site}/polityka-prywatnosci`, changeFrequency: "monthly", priority: 0.2 },
  ];
}
