import { NextResponse } from "next/server";
import { z } from "zod";
import { pinOk, startSession } from "@/lib/scanner";

const tries = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?";
  const r = tries.get(ip) ?? { n: 0, t: Date.now() };
  if (Date.now() - r.t > 15 * 60 * 1000) { r.n = 0; r.t = Date.now(); }
  if (r.n >= 10) return NextResponse.json({ error: "TOO_MANY" }, { status: 429 });
  const p = z.object({ pin: z.string().max(40), name: z.string().trim().min(1).max(40) }).safeParse(await req.json().catch(() => null));
  if (!p.success || !(await pinOk(p.data.pin))) { r.n++; tries.set(ip, r); return NextResponse.json({ error: "BAD_PIN" }, { status: 401 }); }
  await startSession(p.data.name);
  return NextResponse.json({ ok: true });
}
