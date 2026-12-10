import { NextResponse } from "next/server";
import { nipValid } from "@/lib/format";

/** Dane firmy po NIP z Wykazu podatników VAT (biała lista MF) – tylko do podpowiedzi w formularzu faktury. */
const cache = new Map<string, { at: number; data: unknown }>();

export async function GET(_req: Request, { params }: { params: Promise<{ nip: string }> }) {
  const nip = (await params).nip.replace(/\D/g, "");
  if (!nipValid(nip)) return NextResponse.json({ error: "NIP_INVALID" }, { status: 400 });
  const hit = cache.get(nip);
  if (hit && Date.now() - hit.at < 864e5) return NextResponse.json(hit.data);
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date());
  try {
    const r = await fetch(`https://wl-api.mf.gov.pl/api/search/nip/${nip}?date=${date}`, { signal: AbortSignal.timeout(6000), cache: "no-store" });
    if (!r.ok) return NextResponse.json({ error: "NIP_LOOKUP_FAILED" }, { status: 502 });
    const j = (await r.json()) as { result?: { subject?: { name?: string; workingAddress?: string | null; residenceAddress?: string | null; statusVat?: string } | null } };
    const s = j.result?.subject;
    if (!s?.name) return NextResponse.json({ error: "NIP_NOT_FOUND" }, { status: 404 });
    // „UL. PROSTA 1/2, 00-001 WARSZAWA”
    const addr = (s.workingAddress ?? s.residenceAddress ?? "").trim();
    const m = addr.match(/^(.*?),\s*(\d{2}-\d{3})\s+(.+)$/);
    const nice = (x: string) => x.toLowerCase().replace(/(^|[\s\-/.(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\bUl\./g, "ul.").replace(/\bAl\./g, "al.").replace(/\bPl\./g, "pl.").replace(/\bOs\./g, "os.");
    const data = { name: s.name, street: m ? nice(m[1]) : nice(addr), postcode: m?.[2] ?? "", city: m ? nice(m[3]) : "", vat: s.statusVat ?? null };
    cache.set(nip, { at: Date.now(), data });
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "NIP_LOOKUP_FAILED" }, { status: 502 });
  }
}
