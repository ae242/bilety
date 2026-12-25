import { describe, expect, it } from "vitest";

import { classPatch, warsawIso } from "../src/lib/wallet/google";

const want = {
  issuerName: "Fandango Polska",
  logo: { sourceUri: { uri: "https://elfandango.pl/img/logo.png" } },
  homepageUri: { uri: "https://elfandango.pl/koncert" },
};

describe("Google Wallet – aktualizacja istniejącej klasy", () => {
  it("podmienia starą nazwę, logo i adres", () => {
    const have = { issuerName: "Bilety El Fandango", logo: { sourceUri: { uri: "https://bilety.elfandango.pl/img/logo.png" } }, homepageUri: { uri: "https://bilety.elfandango.pl/koncert" } };
    expect(classPatch(want, have)).toEqual(want);
  });
  it("nic nie wysyła, gdy klasa jest aktualna", () => {
    expect(classPatch(want, structuredClone(want))).toBeNull();
  });
});

describe("Google Wallet – godzina koncertu", () => {
  it("podaje czas w Polsce z przesunięciem, zimą i latem", () => {
    expect(warsawIso("2027-02-21T17:00:00+00:00")).toBe("2027-02-21T18:00:00+01:00");
    expect(warsawIso("2027-07-01T16:30:00Z")).toBe("2027-07-01T18:30:00+02:00");
  });
});
