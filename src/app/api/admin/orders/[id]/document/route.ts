import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getOrderById } from "@/lib/data";
import { sendDocEmail } from "@/lib/email";
import { docFilename, firminoConfigured, issueOrderDoc } from "@/lib/firmino";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { fail, isId, ok } from "@/lib/admin/api";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Pobranie PDF paragonu/faktury (wystawia go, jeśli jeszcze nie istnieje). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  if (!firminoConfigured()) return fail("FIRMINO_NOT_CONFIGURED", 503);
  try {
    const doc = await issueOrderDoc(id);
    if (!doc) return fail("DOC_NOT_AVAILABLE", 409);
    return new Response(new Uint8Array(doc.pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${docFilename(doc, id)}"` } });
  } catch (e) { return fail((e as Error).message.slice(0, 300), 502); }
}

/** Wystawia brakujący dokument (albo ponawia po błędzie) i wysyła go klientowi mailem. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  if (!firminoConfigured()) return fail("FIRMINO_NOT_CONFIGURED", 503);
  const order = await getOrderById(id);
  if (!order) return fail("ORDER_NOT_FOUND", 404);
  if (order.status !== "paid") return fail("ORDER_NOT_PAID", 409);
  try {
    const doc = await issueOrderDoc(id);
    if (!doc) return fail("DOC_NOT_AVAILABLE", 409);
    await sendDocEmail(order, doc);
    await db().from("orders").update({ doc_emailed_at: new Date().toISOString() }).eq("id", id);
    await audit(u, "order_document", "order", id, { type: doc.type, number: doc.number });
    return ok({ number: doc.number, type: doc.type });
  } catch (e) { return fail((e as Error).message.slice(0, 300), 502); }
}
