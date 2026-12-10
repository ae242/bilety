import { NextResponse } from "next/server";
import { retryDocs } from "@/lib/docs-retry";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Zadanie dzienne Vercel Cron: dosyła brakujące paragony i faktury. Vercel podpisuje wywołanie CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("unauthorized", { status: 401 });
  const r = await retryDocs();
  if (r.errors.length) console.error("Firmino – dokumenty z błędem", r.errors);
  return NextResponse.json(r);
}
