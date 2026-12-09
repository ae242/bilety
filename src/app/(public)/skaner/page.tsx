import type { Metadata } from "next";
import Scanner from "@/components/Scanner";
import { getEvents } from "@/lib/data";
import { scannerName } from "@/lib/scanner";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Skaner biletów", robots: { index: false, follow: false } };

export default async function ScannerPage() {
  const who = await scannerName();
  const events = (await getEvents(null)).map((e) => ({ slug: e.slug, label: `${e.venue.city} – ${new Date(e.starts_at).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" })}` }));
  return <main className="wrap" style={{ maxWidth: 560 }}><h1>Skaner biletów</h1><Scanner loggedAs={who} events={events} /></main>;
}
