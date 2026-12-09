import { getEvents, getOtherEvents } from "@/lib/data";
import { CONCERTS } from "@/lib/concerts";
import { ALBUMS, ARTIST, BIO, EN_SUMMARY, MUSIC, POLAND, VENUES } from "@/lib/content";
import { faq, presale, priceRange, site } from "@/lib/seo";
import { articlesSorted } from "@/lib/news";
import { dateLong, time } from "@/lib/format";

export const revalidate = 3600;

/** Zwięzły opis strony dla asystentów AI i wyszukiwarek (standard llms.txt). */
export async function GET() {
  const [events, others] = await Promise.all([getEvents(), getOtherEvents().catch(() => [])]);
  const oc = others.filter((o) => CONCERTS[o.slug]);
  const s = site();
  const lines = [
    "# Jesse Cook w Polsce 2027 – oficjalna sprzedaż biletów",
    "",
    `> ${EN_SUMMARY}`,
    "",
    "## Koncerty / Concerts",
    ...events.map((e) => `- [Jesse Cook – ${e.venue.city}, ${dateLong(e.starts_at)}, godz. ${time(e.starts_at)}](${s}/${e.slug}): ${e.venue.name}, ${e.venue.hall}, ${e.venue.street}, ${e.venue.city}. ${e.show_prices ? `Bilety ${priceRange(e)}.` : "Ceny biletów zostaną ogłoszone wraz ze startem sprzedaży."} ${VENUES[e.venue.slug]?.about ?? ""}`),
    "",
    ...(oc.length ? ["## Inne koncerty / Other concerts", ...oc.map((o) => {
      const c = CONCERTS[o.slug];
      return `- [${c.artist} – ${c.program}, ${dateLong(o.starts_at)}, godz. ${time(o.starts_at)}](${s}/${o.slug}): ${o.venue.name}, ${o.venue.street}, ${o.venue.city}. ${c.tagline}. Bilety nienumerowane${o.show_prices && o.categories[0] ? `, ${o.categories[0].price_grosze / 100} zł w przedsprzedaży online` : ""}${c.doorPriceGrosze ? `, ${c.doorPriceGrosze / 100} zł w dniu koncertu` : ""}. ${c.lead}`;
    }), ""] : []),
    "## Jak kupić bilety",
    ...(presale(events) ? ["- Sprzedaż biletów ruszy wkrótce – data startu i ceny zostaną ogłoszone na tej stronie."] : []),
    "- Bilety kupuje się online na tej stronie, z wyborem konkretnego miejsca na planie sali (także na telefonie).",
    "- Płatność: BLIK, przelew, karta, Apple Pay, Google Pay. Bilet: PDF z kodem QR wysyłany e-mailem.",
    "- Oferty dla grup i firm: kontakt z organizatorem.",
    "",
    "## O artyście",
    `- ${ARTIST.short}`,
    ...BIO.map((p) => `- ${p}`),
    `- Oficjalna strona: ${ARTIST.official}`,
    "",
    "## Muzyka",
    ...MUSIC.paragraphs.map((p) => `- ${p}`),
    "",
    "## Dyskografia (albumy studyjne)",
    ...ALBUMS.map((a) => `- ${a.year} – ${a.title}: ${a.note}`),
    "",
    "## Jesse Cook i Polska",
    ...POLAND.paragraphs.map((p) => `- ${p}`),
    "",
    "## FAQ",
    ...faq(events).map((f) => `- ${f.q} ${f.a}`),
    "",
    "## Aktualności",
    ...articlesSorted().map((a) => `- [${a.title}](${s}/aktualnosci/${a.slug}): ${a.lead}`),
    "",
    "## Strony",
    `- [Strona główna](${s}/)`,
    ...events.map((e) => `- [Bilety ${e.venue.city}](${s}/${e.slug})`),
    ...oc.map((o) => `- [${CONCERTS[o.slug].artistShort} – bilety](${s}/${o.slug})`),
    `- [Aktualności](${s}/aktualnosci)`,
    `- [Dla mediów – komunikat, zdjęcia, fakty](${s}/dla-mediow)`,
    `- [RSS](${s}/rss.xml)`,
    `- [Regulamin sprzedaży](${s}/regulamin)`,
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
