import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, requireAdminApi } from "@/lib/admin/auth";
import { body, fail, ok } from "@/lib/admin/api";
import { deleteUnconfirmed, mailerliteConfigured, syncAllConsents } from "@/lib/mailerlite";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sync") }),
  z.object({ action: z.literal("cleanup"), groupId: z.string().regex(/^\d{1,30}$/) }),
]);

/** Newsletter (tylko administrator): przeniesienie zgód z zamówień albo usunięcie niepotwierdzonych zapisów z grupy. */
export async function POST(req: Request) {
  const u = await requireAdminApi(req, "admin");
  if (u instanceof NextResponse) return u;
  if (!mailerliteConfigured()) return fail("MAILERLITE_NOT_CONFIGURED", 503);
  const p = Body.safeParse(await body(req));
  if (!p.success) return fail("INVALID_INPUT");
  try {
    if (p.data.action === "sync") {
      const r = await syncAllConsents();
      await audit(u, "newsletter_sync", "newsletter", undefined, r);
      return ok(r);
    }
    const deleted = await deleteUnconfirmed(p.data.groupId);
    await audit(u, "newsletter_cleanup", "newsletter", p.data.groupId, { deleted });
    return ok({ deleted });
  } catch (e) { return fail((e as Error).message.slice(0, 300), 502); }
}
