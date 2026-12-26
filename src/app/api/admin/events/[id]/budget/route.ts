import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok } from "@/lib/admin/api";

const schema = z.object({
  items: z.array(z.object({ name: z.string().min(1).max(120), grosze: z.number().int().min(0).max(1_000_000_000) })).max(60),
  royaltyPct: z.number().min(0).max(50),
  vatPct: z.number().min(0).max(30),
});

/** Budżet koncertu (tylko administrator). Kwoty trzymamy w bazie, nie w kodzie. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = schema.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("BAD_REQUEST");
  const { error } = await db().from("app_settings").upsert({ key: `budget:${id}`, value: JSON.stringify(p.data), updated_at: new Date().toISOString(), updated_by: u.email });
  if (error) return fail("DB_ERROR", 500);
  await audit(u, "budget_save", "event", id);
  return ok();
}
