import { NextResponse } from "next/server";
import { z } from "zod";
import { mailerliteConfigured } from "@/lib/mailerlite";
import { sendNlConfirm, signNl } from "@/lib/newsletter";

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().max(120).optional(),
  consent: z.literal(true),
  website: z.string().max(0).optional(), // pułapka na boty – pole ukryte, ludzie go nie wypełniają
});

/** Zapis z formularza na elfandango.pl: wysyłamy mail z linkiem potwierdzającym; do MailerLite trafia dopiero po kliknięciu. */
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  if (!mailerliteConfigured()) return NextResponse.json({ error: "NOT_CONFIGURED" }, { status: 503 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
  const token = signNl({ e: p.data.email, n: p.data.name || undefined, ip });
  const link = `https://elfandango.pl/api/newsletter/confirm?t=${encodeURIComponent(token)}`;
  try {
    await sendNlConfirm(p.data.email, p.data.name || null, link);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("newsletter: mail potwierdzający", (e as Error).message);
    return NextResponse.json({ error: "UPSTREAM" }, { status: 502 });
  }
}
