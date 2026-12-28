import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, ok } from "@/lib/admin/api";
import { db } from "@/lib/db";
import { getSchedule, nextFreeSlot } from "@/lib/articles";
import { DRAFTS } from "@/content/artykuly";
import { ArticleEdit } from "@/lib/article-edit";

export const runtime = "nodejs";

const Slug = z.string().refine((s) => DRAFTS.some((d) => d.slug === s), "UNKNOWN_ARTICLE");
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), slug: Slug }),
  z.object({ action: z.literal("approve_at"), slug: Slug, at: z.string().datetime({ offset: true }) }),
  z.object({ action: z.literal("pause"), slug: Slug }),
  z.object({ action: z.literal("reject"), slug: Slug }),
  z.object({ action: z.literal("reset"), slug: Slug }),
  z.object({ action: z.literal("save"), slug: Slug, data: ArticleEdit }),
  z.object({ action: z.literal("restore"), slug: Slug }),
]);

/** Artykuły do publikacji: zatwierdzenie (najbliższy wolny termin albo wskazany), wstrzymanie, odrzucenie, cofnięcie decyzji, edycja treści i powrót do oryginału. */
export async function POST(req: Request) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const p = Body.safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const { action, slug } = p.data;
  const t = db().from("article_schedule");
  const stamp = { decided_by: u.email, decided_at: new Date().toISOString() };
  let publishAt: string | null = null;
  try {
    if (action === "save" || action === "restore") {
      const edits = db().from("article_edits");
      const { error } = action === "save"
        ? await edits.upsert({ slug, data: p.data.data, updated_by: u.email, updated_at: stamp.decided_at })
        : await edits.delete().eq("slug", slug);
      if (error) throw new Error(error.message);
    } else if (action === "approve" || action === "approve_at") {
      if (action === "approve") {
        const rows = await getSchedule();
        const taken = rows.filter((r) => r.slug !== slug && r.status === "approved" && r.publish_at).map((r) => new Date(r.publish_at!));
        publishAt = nextFreeSlot(taken).toISOString();
      } else {
        const at = new Date(p.data.at);
        if (at.getTime() < Date.now() - 60000) return fail("PAST_DATE");
        publishAt = at.toISOString();
      }
      const { error } = await t.upsert({ slug, status: "approved", publish_at: publishAt, ...stamp });
      if (error) throw new Error(error.message);
    } else if (action === "reset") {
      const { error } = await t.delete().eq("slug", slug);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await t.upsert({ slug, status: action === "pause" ? "paused" : "rejected", publish_at: null, ...stamp });
      if (error) throw new Error(error.message);
    }
  } catch (e) { return fail((e as Error).message.slice(0, 300), 502); }
  await audit(u, `article_${action}`, "article", slug, publishAt ? { publish_at: publishAt } : undefined);
  for (const path of ["/aktualnosci", `/aktualnosci/${slug}`, "/", "/fandango", "/fandango/aktualnosci", `/fandango/aktualnosci/${slug}`]) revalidatePath(path);
  return ok({ publish_at: publishAt });
}
