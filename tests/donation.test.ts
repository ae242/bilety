import { describe, expect, it } from "vitest";
import { DONATION_PRESETS, donationGrosze } from "../src/lib/donation";

describe("kwota darowizny", () => {
  it("przyjmuje kwoty z listy i dowolne, także z przecinkiem", () => {
    for (const v of DONATION_PRESETS) expect(donationGrosze(String(v))).toBe(v * 100);
    expect(donationGrosze("25,50")).toBe(2550);
    expect(donationGrosze(" 75 zł ")).toBe(7500);
  });
  it("odrzuca puste, ujemne, poza zakresem i śmieci", () => {
    for (const v of ["", "0", "4,99", "-10", "20000,01", "1e3", "10.123", "abc"]) expect(donationGrosze(v)).toBeNull();
  });
});
