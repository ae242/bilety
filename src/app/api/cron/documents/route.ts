import { NextResponse } from "next/server";
import { retryDocs } from "@/lib/docs-retry";
import { firminoConfigured, firminoPing } from "@/lib/firmino";
import { googleWalletPing } from "@/lib/wallet/google";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Zadanie dzienne Vercel Cron: dosyła brakujące paragony i faktury. Vercel podpisuje wywołanie CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("unauthorized", { status: 401 });
  if (new URL(req.url).searchParams.get("check") === "wallet") return NextResponse.json(await googleWalletPing());
  if (new URL(req.url).searchParams.get("check") === "1") return NextResponse.json({ configured: firminoConfigured(), ...(firminoConfigured() ? await firminoPing() : {}) });
  const r = await retryDocs();
  if (r.errors.length) console.error("Firmino – dokumenty z błędem", r.errors);
  return NextResponse.json(r);
}
