import { NextResponse } from "next/server";
import { getOrderByToken } from "@/lib/data";
import { env } from "@/lib/env";
import { googleWalletConfigured, googleWalletLink } from "@/lib/wallet/google";

export const runtime = "nodejs";
export const maxDuration = 30;

/** „Dodaj do Portfela Google”: tworzy bilety w Google Wallet i przekierowuje do zapisu. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{32,128}$/i.test(token)) return new NextResponse("Nie znaleziono", { status: 404 });
  if (!googleWalletConfigured()) return new NextResponse("Portfel Google nie jest jeszcze dostępny.", { status: 503 });
  const o = await getOrderByToken(token);
  if (!o || o.status !== "paid" || (o.delivery && o.delivery !== "email")) return NextResponse.redirect(`${env.siteUrl()}/zamowienie/${token}`);
  try {
    return NextResponse.redirect(await googleWalletLink(o));
  } catch (e) {
    console.error("Google Wallet", o.id, (e as Error).message);
    return new NextResponse("Nie udało się dodać biletów do Portfela Google. Spróbuj ponownie za chwilę albo użyj biletów PDF.", { status: 502, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}
