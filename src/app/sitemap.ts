import type { MetadataRoute } from "next";
import { getEvents } from "@/lib/data";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const events = await getEvents();
  const now = new Date();
  return [
    { url: `${site}/`, lastModified: now, changeFrequency: "daily", priority: 1, images: [`${site}/img/jesse-cook-1x1.jpg`] },
    ...events.map((e) => ({ url: `${site}/${e.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9, images: [`${site}/img/jesse-cook-1x1.jpg`] })),
    { url: `${site}/regulamin`, changeFrequency: "monthly" as const, priority: 0.2 },
  ];
}
