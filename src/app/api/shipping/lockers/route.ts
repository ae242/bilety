import { NextResponse } from "next/server";
import { lockerIndex } from "@/lib/lockers";
import { searchLockers } from "@/lib/locker-search";

export const maxDuration = 60;

/** GET ?q=… – pasujące Paczkomaty; bez q tylko wczytuje listę, żeby pierwsze wyszukiwanie było szybkie. */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80);
  try {
    const res = searchLockers(await lockerIndex(), q);
    return NextResponse.json(res, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (e) {
    console.error("Lista Paczkomatów", (e as Error).message);
    return NextResponse.json({ error: "LOCKERS_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
