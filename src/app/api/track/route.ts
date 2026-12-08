import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const B = z.object({ metric: z.enum(["visitor", "hold", "switch"]), variant: z.enum(["light", "pantone", "dark"]) });
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;

/** Anonimowy licznik testu wyglądu. Nie zapisuje IP ani identyfikatorów – tylko dzienne sumy. */
export async function POST(req: Request) {
  if (BOT.test(req.headers.get("user-agent") ?? "")) return new NextResponse(null, { status: 204 });
  const p = B.safeParse(await req.json().catch(() => null));
  if (!p.success) return new NextResponse(null, { status: 400 });
  await db().rpc("track_theme", { p_variant: p.data.variant, p_metric: p.data.metric });
  return new NextResponse(null, { status: 204 });
}
