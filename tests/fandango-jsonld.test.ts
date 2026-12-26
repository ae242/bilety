import { expect, test } from "vitest";
import { fdJsonLd } from "../src/lib/fandango";

const c = { slug: "x", artist: "A", title: "T", date: "2027-11-28T18:00:00.000Z", venue: "V", city: "Wrocław", url: "/x", image: "/i.jpg", lead: "l", price: null };
const event = (o: { onSale: boolean; upcoming: boolean }) => JSON.parse(fdJsonLd([{ ...c, ...o }]))["@graph"].find((n: { "@type": string }) => n["@type"] === "MusicEvent");

test("dane dla Google: przedsprzedaż przed startem sprzedaży i koniec po 2 godzinach", () => {
  expect(event({ onSale: false, upcoming: true }).offers.availability).toBe("https://schema.org/PreSale");
  expect(event({ onSale: true, upcoming: false }).offers.availability).toBe("https://schema.org/InStock");
  expect(event({ onSale: false, upcoming: false }).offers.availability).toBe("https://schema.org/SoldOut");
  expect(event({ onSale: true, upcoming: false }).endDate).toBe("2027-11-28T20:00:00.000Z");
});
