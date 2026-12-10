import { describe, expect, it } from "vitest";
import { nextFreeSlot, warsaw } from "@/lib/article-slots";

const pl = (d: Date) => new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "short", timeStyle: "short" }).format(d);

describe("terminy publikacji artykułów", () => {
  it("wieczorem: najbliższy termin to jutro ok. 8:37", () => {
    const now = warsaw(2026, 12, 10, 21, 30);
    expect(pl(nextFreeSlot([], now, () => 0.5))).toBe("11.12.2026, 08:37");
  });
  it("kolejne: 13:56, potem następny dzień rano; przesunięcie najwyżej 6 min", () => {
    const now = warsaw(2026, 12, 10, 21, 30);
    const a = nextFreeSlot([], now, () => 0.5);
    const b = nextFreeSlot([a], now, () => 0.5);
    const c = nextFreeSlot([a, b], now, () => 1);
    expect(pl(b)).toBe("11.12.2026, 13:56");
    expect(pl(c)).toBe("12.12.2026, 08:43");
    expect(pl(nextFreeSlot([a, b], now, () => 0))).toBe("12.12.2026, 08:31");
  });
  it("czas letni: 8:37 w lipcu to 6:37 UTC", () => {
    expect(warsaw(2027, 7, 1, 8, 37).toISOString()).toBe("2027-07-01T06:37:00.000Z");
    expect(warsaw(2027, 1, 1, 8, 37).toISOString()).toBe("2027-01-01T07:37:00.000Z");
  });
  it("w ciągu dnia pomija termin, który już minął lub jest za blisko", () => {
    const now = warsaw(2026, 12, 11, 13, 50);
    expect(pl(nextFreeSlot([], now, () => 0.5))).toBe("12.12.2026, 08:37");
  });
});
