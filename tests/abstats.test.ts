import { describe, expect, it } from "vitest";
import { twoProportionP, verdict } from "../src/lib/admin/abstats";

describe("test A/B – statystyka", () => {
  it("p-value dla znanego przykładu (≈0,066 dla 60/1000 vs 42/1000)", () => {
    expect(twoProportionP(60, 1000, 42, 1000)!).toBeCloseTo(0.0656, 2);
    expect(twoProportionP(80, 1000, 50, 1000)!).toBeLessThan(0.01);
  });
  it("werdykt: za mało danych, brak różnicy, lepszy", () => {
    expect(verdict(3, 50, 1, 50).v).toBe("too_little");
    expect(verdict(52, 1000, 50, 1000).v).toBe("no_difference");
    expect(verdict(80, 1000, 50, 1000).v).toBe("better");
    expect(verdict(50, 1000, 80, 1000).v).toBe("worse");
  });
});
