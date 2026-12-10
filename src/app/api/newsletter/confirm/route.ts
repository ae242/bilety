import { NextResponse } from "next/server";
import { ML_GROUP_SITE, subscribe } from "@/lib/mailerlite";
import { verifyNl } from "@/lib/newsletter";

const DONE = "https://elfandango.pl/newsletter";

/** Kliknięcie linku z maila: zapis w MailerLite (grupa „Strona elfandango.pl”) i strona z podziękowaniem. */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const c = verifyNl(t);
  if (c === "invalid" || c === "expired") return NextResponse.redirect(`${DONE}?status=${c}`, 303);
  try {
    await subscribe({ email: c.e, name: c.n ?? null, group: ML_GROUP_SITE, ip: c.ip ?? null, source: "strona", optedInAt: new Date(c.t) });
    return NextResponse.redirect(`${DONE}?status=ok`, 303);
  } catch (e) {
    console.error("newsletter: potwierdzenie", (e as Error).message);
    return NextResponse.redirect(`${DONE}?status=error`, 303);
  }
}
