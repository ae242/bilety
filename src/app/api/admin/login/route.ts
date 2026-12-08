import { z } from "zod";
import { login } from "@/lib/admin/auth";
import { body, fail, ok } from "@/lib/admin/api";

const tries = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?";
  const r = tries.get(ip) ?? { n: 0, t: Date.now() };
  if (Date.now() - r.t > 15 * 60000) { r.n = 0; r.t = Date.now(); }
  if (r.n >= 20) return fail("TOO_MANY", 429);
  const p = z.object({ email: z.string().trim().max(200), password: z.string().max(200) }).safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const res = await login(p.data.email, p.data.password);
  if (!res.ok) { r.n++; tries.set(ip, r); return fail(res.error, 401); }
  tries.delete(ip);
  return ok();
}
