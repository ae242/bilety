import { NextResponse } from "next/server";
import { z } from "zod";
import { DONATION_MAX, DONATION_MIN } from "@/lib/donation";
import { createDonation } from "@/lib/payments/mollie";

const Body = z.object({ grosze: z.number().int().min(DONATION_MIN * 100).max(DONATION_MAX * 100) });

/** Darowizna: tworzy płatność w Mollie i zwraca adres bramki. */
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "INVALID_AMOUNT" }, { status: 400 });
  try {
    return NextResponse.json({ url: await createDonation(p.data.grosze) });
  } catch (e) {
    console.error("darowizna:", (e as Error).message);
    return NextResponse.json({ error: "UPSTREAM" }, { status: 502 });
  }
}
