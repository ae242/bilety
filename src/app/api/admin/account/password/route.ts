import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, endAllSessions, requireAdminApi } from "@/lib/admin/auth";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/admin/password";
import { body, fail, ok } from "@/lib/admin/api";

/** Zmiana własnego hasła. Po zmianie wszystkie sesje są kończone. */
export async function POST(req: Request) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const p = z.object({ current: z.string().max(200), next: z.string().max(200) }).safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const { data } = await db().from("admin_users").select("password_hash").eq("id", u.id).single();
  if (!data || !(await verifyPassword(p.data.current, data.password_hash))) return fail("BAD_CREDENTIALS", 401);
  if (passwordProblem(p.data.next)) return fail("WEAK_PASSWORD");
  await db().from("admin_users").update({ password_hash: await hashPassword(p.data.next) }).eq("id", u.id);
  await endAllSessions(u.id);
  await audit(u, "password_change", "admin_user", u.id);
  return ok();
}
