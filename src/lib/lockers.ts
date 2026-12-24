import "server-only";
import { indexLockers, type Indexed, type Locker } from "./locker-search";

/** Lista Paczkomatów z publicznego API InPost (bez klucza); odświeżana raz na dobę. */
const API = "https://api-pl-points.easypack24.net/v1/points?type=parcel_locker_only&per_page=500&fields=name,status,location_description,address_details";
type Raw = { name: string; status?: string; location_description?: string | null; address_details?: { city?: string | null; street?: string | null; building_number?: string | null; post_code?: string | null } | null };
type Page = { total_pages: number; items: Raw[] };

async function page(n: number): Promise<Page> {
  const r = await fetch(`${API}&page=${n}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`InPost ${r.status}`);
  return r.json();
}

const toLocker = (p: Raw): Locker => ({
  code: p.name,
  street: [p.address_details?.street, p.address_details?.building_number].filter(Boolean).join(" "),
  city: p.address_details?.city ?? "",
  postcode: p.address_details?.post_code ?? "",
  hint: p.location_description ?? "",
});

async function load(): Promise<Indexed[]> {
  const first = await page(1);
  const items = [...first.items];
  for (let n = 2; n <= first.total_pages; n += 12) {
    const batch = await Promise.all(Array.from({ length: Math.min(12, first.total_pages - n + 1) }, (_, i) => page(n + i)));
    items.push(...batch.flatMap((b) => b.items));
  }
  return indexLockers(items.filter((p) => !p.status || p.status === "Operating" || p.status === "Overloaded").map(toLocker));
}

let cache: { at: number; data: Promise<Indexed[]> } | null = null;
export function lockerIndex(): Promise<Indexed[]> {
  if (!cache || Date.now() - cache.at > 86_400_000) {
    const entry = { at: Date.now(), data: load() };
    entry.data.catch(() => { if (cache === entry) cache = null; });
    cache = entry;
  }
  return cache.data;
}
