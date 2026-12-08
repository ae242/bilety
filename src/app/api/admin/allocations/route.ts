import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, ok } from "@/lib/admin/api";
import { AllocationFields } from "@/lib/admin/schemas";

export async function POST(req: Request) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const p = AllocationFields.partial().extend({ name: z.string().trim().min(1).max(120), event_id: z.string().uuid(), kind: z.enum(["group", "partner", "blocked"]) }).safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const { data, error } = await db().from("allocations").insert({ ...p.data, created_by: u.id }).select("id").single();
  if (error) return fail("DB_ERROR", 500);
  await audit(u, "allocation_create", "allocation", data.id, { kind: p.data.kind, name: p.data.name });
  return ok({ id: data.id });
}
