import { describe, expect, it } from "vitest";
import { indexLockers, searchLockers } from "../src/lib/locker-search";

const index = indexLockers([
  { code: "WRO01A", street: "Świdnicka 10", city: "Wrocław", postcode: "50-066", hint: "" },
  { code: "WAR01A", street: "Świdnicka 3", city: "Warszawa", postcode: "02-700", hint: "" },
  { code: "LDZ01A", street: "Długa 1", city: "Łódź", postcode: "90-001", hint: "" },
]);
const codes = (q: string) => searchLockers(index, q).items.map((l) => l.code);

describe("wyszukiwarka Paczkomatów", () => {
  it("znajduje po ulicy bez polskich znaków", () => expect(codes("swidnicka")).toHaveLength(2));
  it("zawęża miejscowością i pomija „ul.”", () => expect(codes("ul. Świdnicka wroc")).toEqual(["WRO01A"]));
  it("działa dla ł i kodu punktu", () => { expect(codes("dluga lodz")).toEqual(["LDZ01A"]); expect(codes("WAR01A")).toEqual(["WAR01A"]); });
  it("nic nie zwraca dla zbyt krótkiego wpisu", () => expect(codes("św")).toEqual([]));
});
