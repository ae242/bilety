import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware";

const go = (path: string) => middleware(new NextRequest(`https://elfandango.pl${path}`, { headers: { host: "elfandango.pl" } }));

describe("elfandango.pl – adresy z bileterii", () => {
  it.each(["/jesse-cook-wroclaw-2027", "/jesse-cook-warszawa-2027", "/piotr-restecki-wroclaw-2027", "/plyty", "/plyty/flamenko-bueno", "/kontakt"])("301 %s", (p) => {
    const r = go(p);
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe(`https://bilety.elfandango.pl${p}`);
  });
  it("własne strony zostają na miejscu", () => {
    for (const p of ["/", "/festiwal", "/aktualnosci/handpan-co-to-za-instrument-historia-hang"]) expect(go(p).headers.get("x-middleware-rewrite")).toContain("/fandango");
  });
});

describe("jedna domena (SINGLE_DOMAIN)", () => {
  beforeEach(() => { vi.stubEnv("NEXT_PUBLIC_SINGLE_DOMAIN", "1"); });
  afterEach(() => { vi.unstubAllEnvs(); });
  const on = (host: string, path: string) => middleware(new NextRequest(`https://${host}${path}`, { headers: { host } }));

  it.each([
    ["/", "/bilety"], ["/jesse-cook-wroclaw-2027?utm_source=x", "/jesse-cook-wroclaw-2027?utm_source=x"], ["/zamowienie/abc", "/zamowienie/abc"],
    ["/rezerwacja/abc", "/rezerwacja/abc"], ["/plyty/flamenko-bueno", "/plyty/flamenko-bueno"], ["/aktualnosci/x", "/aktualnosci/x"], ["/fandango/festiwal", "/festiwal"],
  ])("stary adres %s → 301", (from, to) => {
    const r = on("bilety.elfandango.pl", from);
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe(`https://elfandango.pl${to}`);
  });
  it("elfandango.pl serwuje sprzedaż bez przekierowań", () => {
    for (const p of ["/jesse-cook-wroclaw-2027", "/plyty", "/kontakt", "/regulamin", "/admin", "/sitemap.xml", "/robots.txt"]) {
      const r = on("elfandango.pl", p);
      expect(r.headers.get("location")).toBeNull();
      expect(r.headers.get("x-middleware-rewrite")).toBeNull();
    }
    expect(on("elfandango.pl", "/bilety").headers.get("x-middleware-rewrite")).toBe("https://elfandango.pl/");
    expect(on("elfandango.pl", "/").headers.get("x-middleware-rewrite")).toContain("/fandango");
    expect(on("elfandango.pl", "/aktualnosci/x").headers.get("x-middleware-rewrite")).toContain("/fandango/aktualnosci/x");
  });
});
