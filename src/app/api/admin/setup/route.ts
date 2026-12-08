import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, login } from "@/lib/admin/auth";
import { hashPassword, passwordProblem } from "@/lib/admin/password";
import { body, fail, ok } from "@/lib/admin/api";

/** Pierwsze konto administratora. Działa tylko, gdy nie ma żadnego konta i podano ADMIN_SETUP_TOKEN. */
export async function POST(req: Request) {
  const want = process.env.ADMIN_SETUP_TOKEN?.trim();
  if (!want) return fail("SETUP_DISABLED", 403);
  const p = z.object({ token: z.string().max(200), email: z.string().trim().toLowerCase().email().max(200), name: z.string().trim().min(2).max(80), password: z.string().max(200) }).safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const a = Buffer.from(p.data.token.trim()), b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return fail("BAD_TOKEN", 403);
  if (passwordProblem(p.data.password)) return fail("WEAK_PASSWORD");
  const { count } = await db().from("admin_users").select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0) return fail("SETUP_DONE", 409);
  const { data, error } = await db().from("admin_users").insert({ email: p.data.email, name: p.data.name, role: "admin", password_hash: await hashPassword(p.data.password) }).select("id").single();
  if (error) return fail("DB_ERROR", 500);
  await audit({ id: data.id, email: p.data.email }, "setup_first_admin", "admin_user", data.id);
  await login(p.data.email, p.data.password);
  return ok();
}
