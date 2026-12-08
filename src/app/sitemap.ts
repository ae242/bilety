import type { MetadataRoute } from "next";
import { getEvents } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const events = await getEvents();
  return [{ url: `${site}/`, changeFrequency: "daily", priority: 1 }, ...events.map((e) => ({ url: `${site}/${e.slug}`, changeFrequency: "daily" as const, priority: 0.9 }))];
}
