import { describe, expect, it } from "vitest";
import { hashPassword, passwordProblem, verifyPassword } from "../src/lib/admin/password";

describe("hasła panelu", () => {
  it("skrót weryfikuje tylko właściwe hasło i ma losową sól", async () => {
    const h = await hashPassword("Fandango-2027-bilety");
    expect(h).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(await verifyPassword("Fandango-2027-bilety", h)).toBe(true);
    expect(await verifyPassword("fandango-2027-bilety", h)).toBe(false);
    expect(await hashPassword("Fandango-2027-bilety")).not.toBe(h);
    expect(await verifyPassword("x", "zly-format")).toBe(false);
  });
  it("wymaga 12 znaków, liter i cyfr", () => {
    expect(passwordProblem("krotkie1")).toMatch(/12/);
    expect(passwordProblem("bezcyfrbezcyfr")).toMatch(/cyfry/);
    expect(passwordProblem("Dobre-haslo-2027")).toBeNull();
  });
});
