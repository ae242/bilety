import { NextResponse } from "next/server";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { fail, isId, ok } from "@/lib/admin/api";
import { adminEvents, allocationSeats, getAllocation } from "@/lib/admin/data";
import { sendGroupReservationEmail } from "@/lib/group";

export const runtime = "nodejs";

/** Mail potwierdzający wstępną rezerwację grupową (kwota i dane do płatności, bez biletów). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdminApi(req);
  if (u instanceof NextResponse) return u;
  const { id } = await params;
  if (!isId(id)) return fail("INVALID_INPUT");
  const a = await getAllocation(id);
  if (!a) return fail("ALLOCATION_NOT_FOUND", 404);
  if (a.kind !== "group" || a.status !== "active") return fail("ALLOCATION_LOCKED", 409);
  const ev = (await adminEvents()).find((e) => e.id === a.event_id);
  if (!ev) return fail("EVENT_NOT_FOUND", 404);
  try {
    await sendGroupReservationEmail(a, ev, await allocationSeats(id));
  } catch (e) {
    const m = (e as Error).message;
    if (["EMAIL_NOT_CONFIGURED", "CONTACT_REQUIRED", "NO_SEATS", "BANK_ACCOUNT_MISSING"].includes(m)) return fail(m, 409);
    console.error("Mail rezerwacji grupowej", m);
    return fail("EMAIL_FAILED", 502);
  }
  await audit(u, "group_reservation_email", "allocation", id, { email: a.contact_email });
  return ok();
}
