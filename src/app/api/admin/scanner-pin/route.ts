import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { hashPassword } from "@/lib/admin/password";
import { body, fail, ok } from "@/lib/admin/api";
import { SCANNER_PIN_KEY, validPin } from "@/lib/scannerPin";

export async function POST(req: Request) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const p = z.object({ pin: z.string().max(40) }).safeParse(await body(req));
  if (!p.success || !validPin(p.data.pin)) return fail("BAD_PIN_FORMAT");
  const { error } = await db().from("app_settings").upsert({ key: SCANNER_PIN_KEY, value: await hashPassword(p.data.pin), updated_at: new Date().toISOString(), updated_by: u.email });
  if (error) return fail("DB_ERROR", 500);
  await audit(u, "scanner_pin_change", "app_setting");
  return ok();
}
