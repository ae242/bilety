import { describe, expect, it } from "vitest";
import { planAt, proposePlan, realization } from "../src/lib/admin/plan";

const plan = [{ date: "2027-01-31", tickets: 100, revenue_grosze: 2000000 }, { date: "2027-03-31", tickets: 400, revenue_grosze: 8000000 }];

describe("plan sprzedaży – obliczenia", () => {
  it("interpoluje liniowo od startu i trzyma ostatnią wartość", () => {
    expect(planAt(plan, "2027-01-01", "2027-01-01").t).toBe(0);
    expect(planAt(plan, "2027-01-01", "2027-01-31").t).toBe(100);
    expect(planAt(plan, "2027-01-01", "2027-03-01").t).toBeCloseTo(100 + 300 * (29 / 59), 5);
    expect(planAt(plan, "2027-01-01", "2027-06-01").t).toBe(400);
  });

  it("liczy wykonanie, różnicę do planu na dziś, kamienie milowe i kanały", () => {
    const daily = [
      { day: "2027-01-10", ch: "online" as const, t: 50, r: 1000000 },
      { day: "2027-01-20", ch: "group" as const, t: 30, r: 450000 },
      { day: "2027-02-10", ch: "partner" as const, t: 40, r: 800000 },
    ];
    const r = realization(plan, daily, { salesStart: "2027-01-01", concert: "2027-04-30", today: "2027-02-14" });
    expect(r.actual).toEqual({ t: 120, r: 2250000 });
    expect(r.channels.partner.t).toBe(40);
    expect(r.milestones[0]).toMatchObject({ actualT: 80, state: "missed" });
    expect(r.milestones[1]).toMatchObject({ actualT: null, state: "open" });
    expect(r.planToday.t).toBeCloseTo(100 + 300 * (14 / 59), 5);
    expect(r.diffToday.t).toBeCloseTo(120 - r.planToday.t, 5);
    expect(r.pace14).toBeCloseTo(40 / 14, 5);
    expect(r.series.at(-1)!.day).toBe("2027-04-30");
    expect(r.series.find((p) => p.day === "2027-02-14")!.actual).toBe(120);
    expect(r.series.find((p) => p.day > "2027-02-14")!.actual).toBeNull();
  });

  it("propozycja planu kończy się dzień przed koncertem pełnym celem i rośnie", () => {
    const p = proposePlan({ start: "2026-12-08", concert: "2027-11-28", tickets: 1400, avgPriceGrosze: 18000 });
    expect(p.at(-1)).toMatchObject({ date: "2027-11-27", tickets: 1400 });
    expect(p[0].date).toBe("2026-12-31");
    for (let i = 1; i < p.length; i++) expect(p[i].tickets).toBeGreaterThanOrEqual(p[i - 1].tickets);
  });
});
