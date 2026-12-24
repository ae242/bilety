import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

const Cat = z.object({
  code: z.string().max(20).optional(),
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(200).nullable().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  price_grosze: z.number().int().min(0).max(10_000_00),
});
const B = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), categories: z.array(Cat).min(1).max(20) }),
  z.object({ action: z.literal("delete"), code: z.string().max(20) }),
  z.object({ action: z.literal("assign"), code: z.string().max(20), seatIds: z.array(z.number().int().positive()).min(1).max(5000) }),
]);

/** Kategorie cen wydarzenia: zapis listy (nazwa, opis, kolor, cena; nowa = bez kodu), usuwanie pustej, przypisanie miejsc. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const { data: cats } = await db().from("price_categories").select("id,code,name,description,color,price_grosze,sort").eq("event_id", id).order("sort");
  if (!cats) return fail("EVENT_NOT_FOUND", 404);

  if (p.data.action === "assign") {
    const r = await db().rpc("admin_assign_category", { p_event_id: id, p_seat_ids: p.data.seatIds, p_code: p.data.code });
    if (r.error) return rpcFail(r.error);
    await audit(u, "category_assign", "event", id, { code: p.data.code, seats: p.data.seatIds.length, changed: r.data });
    revalidatePath("/", "layout");
    return ok({ changed: r.data, skipped: p.data.seatIds.length - (r.data as number) });
  }
  if (p.data.action === "delete") {
    const r = await db().rpc("admin_delete_category", { p_event_id: id, p_code: p.data.code });
    if (r.error) return rpcFail(r.error);
    await audit(u, "category_delete", "event", id, { code: p.data.code });
    revalidatePath("/", "layout");
    return ok();
  }

  const known = new Map(cats.map((c) => [c.code, c]));
  let next = Math.max(0, ...cats.map((c) => Number(c.code)).filter(Number.isFinite)) + 1;
  let sort = 0;
  for (const c of p.data.categories) {
    sort++;
    const row = { name: c.name, description: c.description || null, color: c.color, price_grosze: c.price_grosze, sort };
    if (c.code && known.has(c.code)) {
      const { error } = await db().from("price_categories").update(row).eq("event_id", id).eq("code", c.code);
      if (error) return fail("DB_ERROR", 500);
    } else if (!c.code) {
      const { error } = await db().from("price_categories").insert({ ...row, event_id: id, code: String(next++) });
      if (error) return fail("DB_ERROR", 500);
    } else return fail("INVALID_INPUT");
  }
  await audit(u, "categories_save", "event", id, { before: cats, after: p.data.categories });
  revalidatePath("/", "layout");
  return ok();
}
