import { describe, expect, it } from "vitest";
import { freshPayment } from "../src/lib/purchase";

describe("zakup do GA4", () => {
  const now = Date.parse("2026-12-25T22:00:00Z");
  it("wysyłany tylko tuż po płatności", () => {
    expect(freshPayment("2026-12-25T21:59:00Z", now)).toBe(true);
    expect(freshPayment("2026-12-19T19:59:25Z", now)).toBe(false);
    expect(freshPayment(null, now)).toBe(false);
  });
});
