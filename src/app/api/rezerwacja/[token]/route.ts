import { NextResponse } from "next/server";
import { startReservationPayment } from "@/lib/reservations";

export const runtime = "nodejs";

/** Przycisk „Zapłać” na stronie rezerwacji: nowa płatność w bramce i przekierowanie do niej. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const back = new URL(`/rezerwacja/${token}`, req.url);
  try {
    const r = await startReservationPayment(token);
    if ("url" in r) return NextResponse.redirect(r.url, 303);
    return NextResponse.redirect(back, 303);
  } catch (e) {
    console.error("Płatność rezerwacji", (e as Error).message);
    back.searchParams.set("e", "1");
    return NextResponse.redirect(back, 303);
  }
}
