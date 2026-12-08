import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, endAllSessions, requireAdminApi } from "@/lib/admin/auth";
import { hashPassword, passwordProblem } from "@/lib/admin/password";
import { body, fail, isId, ok } from "@/lib/admin/api";

const B = z.object({ name: z.string().trim().min(2).max(80).optional(), role: z.enum(["admin", "staff"]).optional(), active: z.boolean().optional(), password: z.string().max(200).optional(), unlock: z.boolean().optional() });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const { password, unlock, ...rest } = p.data;
  const patch: Record<string, unknown> = { ...rest };
  if (password !== undefined) {
    if (passwordProblem(password)) return fail("WEAK_PASSWORD");
    patch.password_hash = await hashPassword(password);
  }
  if (unlock) { patch.locked_until = null; patch.failed_logins = 0; }
  if (rest.role === "staff" || rest.active === false) {
    const { data: admins } = await db().from("admin_users").select("id").eq("role", "admin").eq("active", true);
    if ((admins ?? []).length <= 1 && admins?.[0]?.id === id) return fail("LAST_ADMIN", 409);
  }
  const { error } = await db().from("admin_users").update(patch).eq("id", id);
  if (error) return fail("DB_ERROR", 500);
  if (password !== undefined || rest.active === false || rest.role) await endAllSessions(id);
  await audit(u, "user_update", "admin_user", id, { ...rest, password_changed: password !== undefined, unlock: !!unlock });
  return ok();
}
