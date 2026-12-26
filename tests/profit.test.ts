import { expect, test } from "vitest";
import { parseBudgetLines, profitability, type Budget } from "../src/lib/admin/profit";

// Kwoty wymyślone na potrzeby testu.
const b: Budget = { items: [{ name: "Sala", grosze: 920_00 }], royaltyPct: 8, vatPct: 8 };
const o = { salesStart: "2027-01-01", concert: "2027-03-01", today: "2027-01-15", sellable: 20, avgPriceGrosze: 108_00 };

test("próg rentowności, data osiągnięcia i prognoza", () => {
  const none = profitability(b, [], [], o);
  expect([none.breakEven, none.breakEvenTickets, none.profit, none.forecastOn, none.planOn]).toEqual([1080_00, 10, -920_00, null, null]);
  const half = profitability(b, [{ day: "2027-01-10", ch: "online", t: 5, r: 540_00 }], [{ date: "2027-01-11", tickets: 10, revenue_grosze: 1080_00 }], o);
  expect([half.forecastOn, half.planOn, half.reachedOn]).toEqual(["2027-01-29", "2027-01-11", null]);
  const done = profitability(b, [{ day: "2027-01-10", ch: "online", t: 10, r: 1080_00 }], [], o);
  expect([done.reachedOn, done.profit, done.selloutProfit]).toEqual(["2027-01-10", 0, 920_00]);
});

test("wklejone linie budżetu", () => {
  expect(parseBudgetLines("Sala; 1 200,50\nDruk\t300 zł\n")).toEqual([{ name: "Sala", grosze: 120050 }, { name: "Druk", grosze: 30000 }]);
  expect(parseBudgetLines("bez kwoty")).toBeNull();
});
