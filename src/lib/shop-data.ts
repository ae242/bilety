import "server-only";
import { DISCS, shippingMethods, shopBundle, shopProducts } from "./shop";
import type { SeoDisc } from "./shop-seo";
import type { ShopSet } from "@/components/ShopCart";

/** Płyty z bazy (cena, stan) złączone z treściami strony; wspólne dla listy, stron płyt, pliku produktowego i llms.txt. */
export async function shopData() {
  const [all, methods, bundle] = await Promise.all([shopProducts(true), shippingMethods(), shopBundle()]);
  const discs: SeoDisc[] = all.filter((p) => DISCS[p.slug]).map((p) => ({
    slug: p.slug, title: p.title, artist: DISCS[p.slug]?.artist ?? p.artist, description: p.description, price_grosze: p.price_grosze,
    available: p.active && (p.stock == null || p.stock > 0) && methods.length > 0, soldOut: p.active && p.stock === 0, ...DISCS[p.slug],
  }));
  const parts = bundle?.active ? discs.filter((d) => bundle.slugs.includes(d.slug) && d.available) : [];
  const full = parts.reduce((s, d) => s + d.price_grosze, 0);
  const set: ShopSet | null = bundle && parts.length === bundle.slugs.length && full > bundle.price_grosze ? { slugs: bundle.slugs, price_grosze: bundle.price_grosze, full_grosze: full } : null;
  const shipping = methods.map((s) => ({ code: s.code, name: s.name, price_grosze: s.price_grosze }));
  return { discs, shipping, set };
}
