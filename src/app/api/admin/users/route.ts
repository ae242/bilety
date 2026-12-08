import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { hashPassword, passwordProblem } from "@/lib/admin/password";
import { body, fail, ok } from "@/lib/admin/api";

export async function POST(req: Request) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const p = z.object({ email: z.string().trim().toLowerCase().email().max(200), name: z.string().trim().min(2).max(80), role: z.enum(["admin", "staff"]), password: z.string().max(200) }).safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  if (passwordProblem(p.data.password)) return fail("WEAK_PASSWORD");
  const { data, error } = await db().from("admin_users").insert({ email: p.data.email, name: p.data.name, role: p.data.role, password_hash: await hashPassword(p.data.password) }).select("id").single();
  if (error) return fail(error.code === "23505" ? "EMAIL_TAKEN" : "DB_ERROR", error.code === "23505" ? 409 : 500);
  await audit(u, "user_create", "admin_user", data.id, { email: p.data.email, role: p.data.role });
  return ok({ id: data.id });
}
