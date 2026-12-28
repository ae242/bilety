/** Poprawki artykułu z panelu: schemat i nałożenie na oryginał z repozytorium. Czyste funkcje (bez bazy). */
import { z } from "zod";
import type { Article } from "./news";

const text = (max: number) => z.string().trim().min(1).max(max);
/** Tylko adresy https albo ścieżki w serwisie – bez javascript: i //obcy.host. */
const href = z.string().trim().max(500).regex(/^(https:\/\/|\/(?!\/))[^\s\\]*$/);
const image = z.object({ src: z.string().regex(/^\/img\/[\w./-]+$/), w: z.number().int().positive(), h: z.number().int().positive(), alt: text(300), caption: text(500) });
const block = z.union([
  z.object({ h: text(200) }).strict(),
  z.object({ p: text(5000) }).strict(),
  z.object({ list: z.array(text(600)).min(1).max(40) }).strict(),
  z.object({ img: image }).strict(),
  z.object({ video: z.object({ id: z.string().regex(/^[\w-]{6,20}$/), title: text(200) }) }).strict(),
  z.object({ promo: z.object({ text: text(600), href, label: text(80) }) }).strict(),
]);
export const ArticleEdit = z.object({
  title: text(200),
  seoTitle: z.string().trim().max(120).optional(),
  lead: text(1000),
  keywords: z.array(text(80)).max(20),
  image: image.optional(),
  body: z.array(block).min(1).max(100),
});
export type ArticleEdit = z.infer<typeof ArticleEdit>;

/** Poprawka zapisana po publikacji ustawia datę „Zaktualizowano”. Błędny zapis w bazie nie psuje strony – zostaje oryginał. */
export function applyEdit<T extends Article>(a: T, row: { data: unknown; updated_at: string } | undefined): T {
  if (!row) return a;
  const p = ArticleEdit.safeParse(row.data);
  if (!p.success) return a;
  const at = new Date(row.updated_at);
  const later = a.published && at > new Date(a.published) && (!a.updated || at > new Date(a.updated));
  return { ...a, ...p.data, seoTitle: p.data.seoTitle || undefined, ...(later ? { updated: at.toISOString().replace(/\.\d{3}Z$/, "Z") } : {}) };
}
