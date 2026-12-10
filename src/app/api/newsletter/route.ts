import { NextResponse } from "next/server";
import { z } from "zod";
import { mailerliteConfigured, ML_GROUP_SITE, subscribe } from "@/lib/mailerlite";

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().max(120).optional(),
  consent: z.literal(true),
  website: z.string().max(0).optional(), // pułapka na boty – pole ukryte, ludzie go nie wypełniają
});

/** Zapis na newsletter z formularza na elfandango.pl → MailerLite (grupa „Strona elfandango.pl”). */
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  if (!mailerliteConfigured()) return NextResponse.json({ error: "NOT_CONFIGURED" }, { status: 503 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  try {
    await subscribe({ email: p.data.email, name: p.data.name || null, group: ML_GROUP_SITE, ip, source: "strona" });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("newsletter", (e as Error).message);
    return NextResponse.json({ error: "UPSTREAM" }, { status: 502 });
  }
}
