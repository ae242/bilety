import { describe, expect, it, vi, afterEach } from "vitest";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { makeRange, pivotFunnel } from "@/lib/admin/ga4";

describe("GA4 – zakres dat", () => {
  it("poprzedni okres ma tę samą długość i kończy się dzień przed", () => {
    expect(makeRange("2026-11-12", "2026-12-09")).toEqual({ from: "2026-11-12", to: "2026-12-09", prevFrom: "2026-10-15", prevTo: "2026-11-11", days: 28 });
    expect(makeRange("2026-12-09", "2026-12-09")).toMatchObject({ prevFrom: "2026-12-08", prevTo: "2026-12-08", days: 1 });
  });
});

describe("GA4 – lejek per wartość wymiaru", () => {
  it("bierze użytkowników kroków, zdarzenia i przychód zakupu", () => {
    const rows = [
      { d: ["pantone", "view_item"], m: [30, 20, 0] },
      { d: ["pantone", "add_to_cart"], m: [6, 5, 0] },
      { d: ["pantone", "purchase"], m: [3, 2, 720] },
      { d: ["", "view_item"], m: [4, 4, 0] },
    ];
    expect(pivotFunnel(rows)).toEqual([
      { key: "pantone", view: 20, cart: 5, checkout: 0, purchase: 3, buyers: 2, revenue: 720 },
      { key: "(not set)", view: 4, cart: 0, checkout: 0, purchase: 0, buyers: 0, revenue: 0 },
    ]);
  });
});

describe("GA4 – logowanie kontem usługi", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });
  it("podpisuje JWT kluczem z GA4_CREDENTIALS i woła runReport z tokenem", async () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    vi.stubEnv("GA4_CREDENTIALS", JSON.stringify({ client_email: "p@x.iam.gserviceaccount.com", private_key: pem.replace(/\n/g, "\\n") }));
    const calls: { url: string; body: string; auth?: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, body: String(init.body), auth: (init.headers as Record<string, string>).authorization });
      if (url.includes("oauth2")) return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }));
      return new Response(JSON.stringify({ rows: [] }));
    });
    const ga = await import("@/lib/admin/ga4");
    expect(ga.ga4Configured()).toBe(true);
    const rep = await ga.ga4Report(ga.makeRange("2026-12-01", "2026-12-03"));
    expect(rep.daily).toHaveLength(3);
    expect(rep.errors).toEqual([]);
    const jwt = new URLSearchParams(calls[0].body).get("assertion")!;
    const [h, b, s] = jwt.split(".");
    expect(createVerify("RSA-SHA256").update(`${h}.${b}`).verify(publicKey, Buffer.from(s, "base64url"))).toBe(true);
    expect(JSON.parse(Buffer.from(b, "base64url").toString()).scope).toContain("analytics.readonly");
    expect(calls.slice(1).every((c) => c.auth === "Bearer tok" && c.url.includes("/properties/568421170:"))).toBe(true);
  });
});
