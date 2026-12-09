import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, isId, ok, rpcFail } from "@/lib/admin/api";

const B = z.object({
  email: z.string().trim().toLowerCase().email().max(200).optional(),
  full_name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).nullish().transform((v) => (v ? v : null)),
  admin_note: z.string().trim().max(4000).nullish().transform((v) => (v ? v : null)),
});

/** Poprawa danych klienta (np. literówka w e-mailu) i notatka obsługi. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  const p = B.safeParse(await body(req));
  if (!isId(id) || !p.success) return fail("INVALID_INPUT");
  const { data: before } = await db().from("orders").select("email,full_name,phone,admin_note").eq("id", id).maybeSingle();
  if (!before) return fail("ORDER_NOT_FOUND", 404);
  const { error } = await db().from("orders").update(p.data).eq("id", id);
  if (error) return fail("DB_ERROR", 500);
  await audit(u, "order_update", "order", id, { before, after: p.data });
  return ok();
}

/** Trwałe usunięcie wygasłego zamówienia (porzucony koszyk) – tylko administrator. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const { data: before } = await db().from("orders").select("ref,email,full_name,total_grosze,created_at,status").eq("id", id).maybeSingle();
  if (!before) return fail("ORDER_NOT_FOUND", 404);
  const { error } = await db().rpc("admin_delete_order", { p_order_id: id });
  if (error) return rpcFail(error);
  await audit(u, "order_delete", "order", id, before);
  return ok();
}
