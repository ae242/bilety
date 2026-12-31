import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, ok } from "@/lib/admin/api";
import { db } from "@/lib/db";
import { parseAccount } from "@/lib/bank";
import { BANK_KEY, DONATION_KEY } from "@/lib/group";

export const runtime = "nodejs";

/** Numery kont: do przelewów od grup i do darowizn. Zmienia tylko administrator; pusty tekst usuwa numer. */
export async function POST(req: Request) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  if (u.role !== "admin") return fail("FORBIDDEN", 403);
  const p = z.object({ account: z.string().max(60), target: z.enum(["group", "donation"]).default("group") }).safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const key = p.data.target === "donation" ? DONATION_KEY : BANK_KEY;
  const raw = p.data.account.trim();
  const account = raw ? parseAccount(raw) : null;
  if (raw && !account) return fail("BANK_ACCOUNT_INVALID");
  const { error } = account
    ? await db().from("app_settings").upsert({ key, value: account, updated_at: new Date().toISOString(), updated_by: u.email })
    : await db().from("app_settings").delete().eq("key", key);
  if (error) return fail("DB_ERROR", 500);
  await audit(u, "bank_account_change", "settings", key, { ends: account?.slice(-4) ?? null });
  return ok();
}
