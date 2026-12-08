import { logout, sameOrigin } from "@/lib/admin/auth";
import { fail, ok } from "@/lib/admin/api";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("BAD_ORIGIN", 403);
  await logout();
  return ok();
}
