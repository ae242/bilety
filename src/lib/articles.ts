import "server-only";
import { ARTICLES, type Article } from "./news";
import { DRAFTS, type Draft } from "@/content/artykuly";
import { db } from "./db";
import { applyEdit } from "./article-edit";
export { SLOTS, nextFreeSlot } from "./article-slots";

/**
 * Artykuły do publikacji (szkice z src/content/artykuly) trafiają na strony dopiero po zatwierdzeniu w panelu.
 * Zatwierdzenie zapisuje w tabeli article_schedule termin publikacji – najbliższy wolny z dwóch dziennych okienek
 * (ok. 8:37 i 13:56 czasu polskiego, z losowym przesunięciem o kilka minut). Artykuł pojawia się na
 * bilety.elfandango.pl i elfandango.pl, gdy ten termin minie (strony odświeżają się co 5 minut).
 */
export type ScheduleRow = { slug: string; status: "approved" | "paused" | "rejected"; publish_at: string | null; decided_by: string | null; decided_at: string | null; note: string | null };
export type DraftState = { draft: Draft; row: ScheduleRow | null; state: "pending" | "scheduled" | "published" | "paused" | "rejected"; edit: EditRow | null };


export async function getSchedule(): Promise<ScheduleRow[]> {
  const { data, error } = await db().from("article_schedule").select("slug,status,publish_at,decided_by,decided_at,note");
  if (error) throw new Error(error.message);
  return (data ?? []) as ScheduleRow[];
}

export type EditRow = { slug: string; data: unknown; updated_by: string | null; updated_at: string };

/** Poprawki z panelu. Brak tabeli albo błąd bazy = strony pokazują oryginały. */
export async function getEdits(): Promise<Map<string, EditRow>> {
  try {
    const { data, error } = await db().from("article_edits").select("slug,data,updated_by,updated_at");
    if (error) throw new Error(error.message);
    return new Map(((data ?? []) as EditRow[]).map((r) => [r.slug, r]));
  } catch (e) { console.error("article_edits", (e as Error).message); return new Map(); }
}

const toArticle = (d: Draft, publishAt: string, edit?: EditRow): Article => applyEdit({ ...d, published: new Date(publishAt).toISOString().replace(/\.\d{3}Z$/, "Z") }, edit);

/** Wszystkie artykuły widoczne publicznie teraz (stałe + zatwierdzone szkice po terminie), od najnowszego. */
/** site: tylko artykuły, których jedyną (kanoniczną) stroną jest bilety.elfandango.pl albo elfandango.pl. */
export async function liveArticles(site?: "bilety" | "fandango", now = new Date()): Promise<Article[]> {
  let rows: ScheduleRow[] = [];
  try { rows = await getSchedule(); } catch { rows = []; }
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const edits = await getEdits();
  const fromDrafts = DRAFTS.flatMap((d) => {
    const r = bySlug.get(d.slug);
    return r?.status === "approved" && r.publish_at && new Date(r.publish_at) <= now ? [toArticle(d, r.publish_at, edits.get(d.slug))] : [];
  });
  return [...ARTICLES, ...fromDrafts].filter((a) => !site || (a.home ?? "bilety") === site).sort((a, b) => b.published.localeCompare(a.published));
}

export async function liveArticle(slug: string): Promise<Article | undefined> {
  return (await liveArticles()).find((a) => a.slug === slug);
}

/** Podgląd w panelu: szkic jak opublikowany artykuł (z datą planowaną albo teraz). */
export function previewArticle(slug: string, publishAt?: string | null, edit?: EditRow): Article | undefined {
  const d = DRAFTS.find((x) => x.slug === slug);
  return d ? toArticle(d, publishAt ?? new Date().toISOString(), edit) : undefined;
}

export async function draftStates(): Promise<DraftState[]> {
  const rows = await getSchedule();
  const edits = await getEdits();
  const now = Date.now();
  return DRAFTS.map((draft) => {
    const row = rows.find((r) => r.slug === draft.slug) ?? null;
    const state: DraftState["state"] = !row ? "pending" : row.status === "approved" ? (row.publish_at && new Date(row.publish_at).getTime() <= now ? "published" : "scheduled") : row.status;
    return { draft: applyEdit({ ...draft, published: "" }, edits.get(draft.slug)), row, state, edit: edits.get(draft.slug) ?? null };
  });
}

