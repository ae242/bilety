import { describe, expect, it } from "vitest";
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
