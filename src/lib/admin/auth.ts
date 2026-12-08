import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { db } from "../db";
import { verifyPassword } from "./password";

export type AdminRole = "admin" | "staff";
export type AdminUser = { id: string; email: string; name: string; role: AdminRole };

const COOKIE = "adm";
const SESSION_HOURS = 12;
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** Bieżący zalogowany użytkownik panelu (raz na żądanie). */
export const currentAdmin = cache(async (): Promise<AdminUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{40,}$/.test(token)) return null;
  const { data } = await db()
    .from("admin_sessions")
    .select("expires_at, user:admin_users(id,email,name,role,active)")
    .eq("token_hash", sha(token))
    .maybeSingle();
  const u = (data as unknown as { expires_at: string; user: AdminUser & { active: boolean } } | null);
  if (!u || !u.user?.active || new Date(u.expires_at) < new Date()) return null;
  return { id: u.user.id, email: u.user.email, name: u.user.name, role: u.user.role };
});

export async function requireAdminPage(role?: AdminRole): Promise<AdminUser> {
  const u = await currentAdmin();
  if (!u) redirect("/admin/login");
  if (role === "admin" && u.role !== "admin") redirect("/admin");
  return u;
}

/** Dla tras API panelu: użytkownik albo gotowa odpowiedź z błędem. Zmiany wymagają nagłówka Origin z tej samej domeny. */
export async function requireAdminApi(req: Request, role?: AdminRole): Promise<AdminUser | NextResponse> {
  if (req.method !== "GET" && !sameOrigin(req)) return NextResponse.json({ error: "BAD_ORIGIN" }, { status: 403 });
  const u = await currentAdmin();
  if (!u) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (role === "admin" && u.role !== "admin") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  return u;
}

export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); } catch { return false; }
}

type LoginResult = { ok: true } | { ok: false; error: "BAD_CREDENTIALS" | "LOCKED" };

export async function login(email: string, password: string): Promise<LoginResult> {
  const { data: u } = await db()
    .from("admin_users")
    .select("id,password_hash,active,failed_logins,locked_until")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  if (!u || !u.active) {
    await verifyPassword(password, "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86)); // ten sam czas odpowiedzi
    return { ok: false, error: "BAD_CREDENTIALS" };
  }
  if (u.locked_until && new Date(u.locked_until) > new Date()) return { ok: false, error: "LOCKED" };
  if (!(await verifyPassword(password, u.password_hash))) {
    const fails = (u.failed_logins ?? 0) + 1;
    await db().from("admin_users").update({
      failed_logins: fails >= MAX_FAILS ? 0 : fails,
      locked_until: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : null,
    }).eq("id", u.id);
    await audit({ id: u.id, email: email.trim().toLowerCase() }, "login_failed", "admin_user", u.id, fails >= MAX_FAILS ? { locked: true } : undefined);
    return { ok: false, error: fails >= MAX_FAILS ? "LOCKED" : "BAD_CREDENTIALS" };
  }
  const token = randomBytes(32).toString("base64url");
  const h = await headers();
  await db().from("admin_sessions").insert({
    token_hash: sha(token), user_id: u.id,
    expires_at: new Date(Date.now() + SESSION_HOURS * 3600000).toISOString(),
    ip: h.get("x-forwarded-for")?.split(",")[0] ?? null, user_agent: h.get("user-agent")?.slice(0, 200) ?? null,
  });
  await db().from("admin_users").update({ failed_logins: 0, locked_until: null, last_login_at: new Date().toISOString() }).eq("id", u.id);
  await db().from("admin_sessions").delete().lt("expires_at", new Date().toISOString());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_HOURS * 3600,
  });
  await audit({ id: u.id, email: email.trim().toLowerCase() }, "login", "admin_user", u.id);
  return { ok: true };
}

export async function logout() {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (token) await db().from("admin_sessions").delete().eq("token_hash", sha(token));
  c.delete(COOKIE);
}

/** Wylogowuje użytkownika ze wszystkich urządzeń (np. po zmianie hasła lub dezaktywacji). */
export async function endAllSessions(userId: string) {
  await db().from("admin_sessions").delete().eq("user_id", userId);
}

export async function audit(user: Pick<AdminUser, "id" | "email"> | null, action: string, entity?: string, entityId?: string, details?: unknown) {
  const { error } = await db().from("audit_log").insert({
    user_id: user?.id ?? null, user_email: user?.email ?? null, action, entity: entity ?? null, entity_id: entityId ?? null, details: details ?? null,
  });
  if (error) console.error("audit_log", error.message);
}
