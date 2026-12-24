import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, ok } from "@/lib/admin/api";

const B = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("product"), slug: z.string().max(80),
    price_grosze: z.number().int().min(0).max(100_000_00), stock: z.number().int().min(0).max(100000).nullable(),
    active: z.boolean(), description: z.string().trim().max(600).nullable(),
  }),
  z.object({ action: z.literal("bundle"), price_grosze: z.number().int().min(1).max(100_000_00), active: z.boolean() }),
  z.object({ action: z.literal("shipping"), code: z.enum(["paczkomat", "kurier"]), price_grosze: z.number().int().min(0).max(1000_00), active: z.boolean() }),
]);

/** Sklep: cena, stan magazynu i widoczność płyt; koszty dostawy (wspólne dla płyt i biletów kolekcjonerskich). Tylko administrator. */
export async function POST(req: Request) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  const p = B.safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  const b = p.data;
  if (b.action === "product") {
    const { data, error } = await db().from("products").update({ price_grosze: b.price_grosze, stock: b.stock, active: b.active, description: b.description || null }).eq("slug", b.slug).select("id");
    if (error) return fail("DB_ERROR", 500);
    if (!data?.length) return fail("INVALID_INPUT", 404);
    await audit(u, "product_update", "product", data[0].id, b);
  } else if (b.action === "bundle") {
    const { error } = await db().from("shop_bundle").update({ price_grosze: b.price_grosze, active: b.active }).eq("id", 1);
    if (error) return fail("DB_ERROR", 500);
    await audit(u, "bundle_update", "bundle", undefined, b);
  } else {
    const { error } = await db().from("shipping_methods").update({ price_grosze: b.price_grosze, active: b.active }).eq("code", b.code);
    if (error) return fail("DB_ERROR", 500);
    await audit(u, "shipping_update", "shipping", undefined, b);
  }
  revalidatePath("/", "layout");
  return ok();
}
