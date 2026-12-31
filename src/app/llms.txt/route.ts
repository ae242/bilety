import { SHOP_DOMAIN } from "@/lib/domain";
import { SHOP_ARTICLES } from "@/lib/domain";
import { getEvents, getOtherEvents, salesStatus, type EventFull } from "@/lib/data";
import { HISTORY, ORG_FACTS, PEOPLE } from "@/lib/org";
import { env } from "@/lib/env";
import { CONTACT, contactAddress, mailingAddress } from "@/lib/contact";
import { CONCERTS } from "@/lib/concerts";
import { ALBUMS, ARTIST, BIO, EN_SUMMARY, MUSIC, POLAND, VENUES } from "@/lib/content";
import { faq, presale, priceRange, site } from "@/lib/seo";
import { liveArticles } from "@/lib/articles";
import { shopData } from "@/lib/shop-data";
import { discFaq, discName, discUrl } from "@/lib/shop-seo";

import { dateLong, time, zl } from "@/lib/format";

export const revalidate = 3600;

/** Zwięzły opis strony dla asystentów AI i wyszukiwarek (standard llms.txt). */
export async function GET() {
  const [events, others] = await Promise.all([getEvents(), getOtherEvents().catch(() => [])]);
  const oc = others.filter((o) => CONCERTS[o.slug]);
  const s = site();
  const shop = await shopData().catch(() => ({ discs: [], shipping: [], set: null }));
  const org = env.organizer();
  const orgName = org.name.startsWith("[") ? "Fandango Polska" : org.name;
  const mail = org.supportEmail;
  const status = salesStatus;
  const reduced = (e: EventFull) => {
    const r = e.reduced_enabled ? e.categories.find((c) => c.reduced_price_grosze != null) : undefined;
    return r ? ` Bilety ulgowe: ${zl(r.reduced_price_grosze!)}${e.reduced_info ? ` (${e.reduced_info})` : ""}.` : "";
  };
  const lines = [
    "# Fandango Polska – oficjalna sprzedaż biletów na koncerty",
    "",
    `> ${SHOP_DOMAIN} to oficjalny serwis biletowy organizatora – ${orgName}. Sprzedajemy bilety na koncerty z cyklu „Jesse Cook w Polsce 2027” (Wrocław, NFM – 28.11.2027; Warszawa, Filharmonia Narodowa – 1.12.2027)${oc.length ? ` oraz inne koncerty: ${oc.map((o) => `${CONCERTS[o.slug].artist} – ${CONCERTS[o.slug].program} (${o.venue.city}, ${o.venue.name}, ${new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "numeric", year: "numeric" }).format(new Date(o.starts_at))})`).join(", ")}` : ""}. Kontakt: ${mail}.`,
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
    ...(presale(events) ? ["- Jesse Cook: sprzedaż biletów ruszy wkrótce – data startu i ceny zostaną ogłoszone na tej stronie."] : []),
    ...events.map((e) => `- Jesse Cook ${e.venue.city}: ${status(e)}. Bilety numerowane – konkretne miejsce wybiera się na interaktywnym planie sali (także na telefonie).${reduced(e)}`),
    ...oc.map((o) => `- ${CONCERTS[o.slug].artistShort} (${o.venue.name}, ${o.venue.city}): ${status(o)}. Bilety nienumerowane – wybiera się tylko liczbę biletów, na sali wolny wybór miejsc.${reduced(o)}${CONCERTS[o.slug].doorPriceGrosze ? ` W dniu koncertu bilety przy wejściu ${zl(CONCERTS[o.slug].doorPriceGrosze!)}, jeśli zostaną wolne miejsca.` : ""}`),
    "- Wybrane bilety są rezerwowane na kilka minut, żeby spokojnie podać dane i zapłacić.",
    "- Płatność: BLIK, przelew, karta, Apple Pay, Google Pay. Bilet: PDF z kodem QR wysyłany e-mailem – można go pokazać na telefonie albo wydrukować.",
    `- Oferty dla grup i firm oraz pytania o zamówienia: ${mail}.`,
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
    ...oc.flatMap((o) => {
      const c = CONCERTS[o.slug];
      return [
        `## FAQ – ${c.artist}, ${c.program} (${o.venue.city})`,
        `- Kiedy i gdzie jest koncert? ${dateLong(o.starts_at)}, godz. ${time(o.starts_at)}, ${o.venue.name}, ${o.venue.street}, ${o.venue.city}.`,
        `- Kiedy można kupić bilety? ${status(o).charAt(0).toUpperCase() + status(o).slice(1)}, wyłącznie online na ${s}/${o.slug}.`,
        ...c.faq.map((f) => `- ${f.q} ${f.a}`),
        `- Jak dojechać? ${c.venue.access}`,
        "",
      ];
    }),
    ...(shop.discs.length ? [
      "## Płyty CD z muzyką flamenco / Flamenco CDs",
      ...shop.discs.map((d) => `- [${discName(d)}](${discUrl(s, d)}): ${d.about}${d.available ? ` Cena ${zl(d.price_grosze)}.` : ""} Utwory: ${d.tracks.map((t) => t.title).join("; ")}.`),
      ...discFaq(shop.discs, shop.shipping, shop.set).map((f) => `- ${f.q} ${f.a}`),
      "",
    ] : []),
    "## O organizatorze",
    `- ${CONTACT.name} – wrocławska organizacja kulturalna wpisana do KRS w 2021 roku (KRS ${ORG_FACTS.krs}). ${ORG_FACTS.mission}`,
    ...HISTORY.map((h) => `- ${h.year} – ${h.title}: ${h.text}`),
    `- Adres do korespondencji: ${mailingAddress}.`,
    `- Wsparcie (1,5% podatku, FaniMani, darowizny) i statut: ${s}/wesprzyj`,
    `- Prezes: ${PEOPLE["katarzyna-krzysztyniak"].name} (${s}/autor/katarzyna-krzysztyniak). Więcej: ${s}/o-nas`,
    "",
    "## Kontakt",
    `- Organizator i sprzedawca biletów: ${CONTACT.name}, ${contactAddress}${org.details.startsWith("[") ? "" : ` (${org.details})`}.`,
    `- E-mail: ${CONTACT.email}.`,
    `- Pytania o bilety, zamówienia, zwroty i oferty grupowe: ${mail}.`,
    `- Strona kontaktowa: ${s}/kontakt. Media: ${s}/dla-mediow – komunikat prasowy, zdjęcia, fakty.`,
    "",
    "## Aktualności",
    ...(await liveArticles(SHOP_ARTICLES)).map((a) => `- [${a.title}](${s}/aktualnosci/${a.slug}): ${a.lead}`),
    "",
    "## Strony",
    `- [Strona główna](${s}/)`,
    ...events.map((e) => `- [Bilety ${e.venue.city}](${s}/${e.slug})`),
    ...oc.map((o) => `- [${CONCERTS[o.slug].artistShort} – bilety](${s}/${o.slug})`),
    `- [Płyty CD](${s}/plyty)`,
    `- [Plik produktowy płyt (XML)](${s}/plyty/feed.xml)`,
    `- [Aktualności](${s}/aktualnosci)`,
    `- [Dla mediów – komunikat, zdjęcia, fakty](${s}/dla-mediow)`,
    `- [RSS](${s}/rss.xml)`,
    `- [O nas – Fandango Polska](${s}/o-nas)`,
    `- [Kontakt](${s}/kontakt)`,
    `- [Regulamin sprzedaży](${s}/regulamin)`,
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
