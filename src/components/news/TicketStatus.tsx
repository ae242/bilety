import Link from "next/link";
import { salesStatus, type EventFull } from "@/lib/data";
import { CONCERTS } from "@/lib/concerts";
import { zl } from "@/lib/format";

const evName = (e: EventFull) => (CONCERTS[e.slug] ? `${CONCERTS[e.slug].artistShort} – ${e.venue.city}` : `Jesse Cook – ${e.venue.city}`);
const priceLine = (e: EventFull) => {
  const c = e.categories.filter((x) => x.price_grosze > 0);
  if (!e.show_prices || !c.length) return "";
  const lo = Math.min(...c.map((x) => x.price_grosze)), hi = Math.max(...c.map((x) => x.price_grosze));
  const red = e.reduced_enabled ? c.find((x) => x.reduced_price_grosze != null)?.reduced_price_grosze : undefined;
  return ` · ${lo === hi ? zl(lo) : `${zl(lo)}–${zl(hi)}`}${red != null ? `, ulgowy ${zl(red)}` : ""}`;
};

/** Ramka „Bilety – stan na dziś” w artykułach. */
export default function TicketStatus({ events }: { events: EventFull[] }) {
  if (!events.length) return null;
  return (
    <div className="article-status" role="note">
      <b>Bilety – stan na dziś</b>
      <ul>{events.map((e) => <li key={e.slug}><Link href={`/${e.slug}`}>{evName(e)}</Link>: {salesStatus(e)}{priceLine(e)}</li>)}</ul>
    </div>
  );
}
