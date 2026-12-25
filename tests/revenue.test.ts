import { describe, expect, it } from "vitest";
import { revenueTotals, soldAt } from "../src/lib/admin/revenue";

const rows = [
  { code: "k1", name: "Kategoria 1", price: 29700, pool: 100, sold: 0, blocked: 0 },
  { code: "k2", name: "Kategoria 2", price: 10000, pool: 10, sold: 8, blocked: 5 },
];

describe("symulacja przychodu", () => {
  it("100% puli daje maksymalny przychód", () => {
    const t = revenueTotals(rows, () => 100);
    expect(t.revenue).toBe(100 * 29700 + 10 * 10000);
    expect(t.max).toBe(t.revenue);
  });
  it("nie schodzi poniżej już sprzedanych i trzyma się 0–100%", () => {
    expect(soldAt(rows[1], 50)).toBe(8);
    expect(soldAt(rows[0], 150)).toBe(100);
    expect(revenueTotals(rows, () => 0).revenue).toBe(8 * 10000);
  });
});
