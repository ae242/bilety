import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeatPicker from "@/components/SeatPicker";
import { getEvent } from "@/lib/data";
import { dateLong, time } from "@/lib/format";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  if (!e) return {};
  const title = `Jesse Cook – ${e.venue.city}, ${dateLong(e.starts_at)}`;
  return { title, description: `Bilety na koncert Jesse Cooka: ${e.venue.name}, ${e.venue.hall}. Wybierz miejsce na planie sali.`, alternates: { canonical: `/${e.slug}` }, openGraph: { title, type: "website" } };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = await getEvent((await params).slug);
  if (!e) notFound();
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const minPrice = Math.min(...e.categories.map((c) => c.price_grosze));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicEvent",
    name: `Jesse Cook – koncert, ${e.venue.city}`,
    description: e.description ?? undefined,
    startDate: new Date(e.starts_at).toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: e.venue.name, address: { "@type": "PostalAddress", streetAddress: e.venue.street, postalCode: e.venue.postal_code, addressLocality: e.venue.city, addressCountry: "PL" } },
    performer: { "@type": "Person", name: "Jesse Cook" },
    organizer: { "@type": "Organization", name: process.env.ORGANIZER_NAME ?? "", url: site },
    offers: { "@type": "Offer", url: `${site}/${e.slug}`, price: (minPrice / 100).toFixed(2), priceCurrency: "PLN", availability: e.sales_open ? "https://schema.org/InStock" : "https://schema.org/PreOrder" },
  };
  return (
    <main className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <h1>Jesse Cook · {e.venue.city}</h1>
      <p className="meta">
        <b style={{ color: "var(--ink)" }}>{dateLong(e.starts_at)}, godz. {time(e.starts_at)}</b>{e.doors_at ? ` · drzwi od ${time(e.doors_at)}` : ""}<br />
        {e.venue.name}, {e.venue.hall} · {[e.venue.street, e.venue.city].filter(Boolean).join(", ")}
      </p>
      <SeatPicker slug={e.slug} title={e.title} maxPerOrder={e.max_per_order} levels={e.venue.layout.levels} seatRadius={e.venue.layout.seatRadius} categories={e.categories} salesOpen={e.sales_open} />
    </main>
  );
}
