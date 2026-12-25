import { describe, expect, it } from "vitest";
import { hashPassword } from "../src/lib/admin/password";
import { matchPin, validPin } from "../src/lib/scannerPin";

describe("PIN skanera", () => {
  it("bez PIN-u w bazie działa zmienna, po ustawieniu tylko nowy PIN", async () => {
    const env = () => "111111";
    expect(await matchPin("111111", null, env)).toBe(true);
    const hash = await hashPassword("654321");
    expect(await matchPin("654321", hash, env)).toBe(true);
    expect(await matchPin("111111", hash, env)).toBe(false);
  });
  it("wymaga 6–12 cyfr", () => {
    expect([validPin("12345"), validPin("123456"), validPin("abc123"), validPin("1234567890123")]).toEqual([false, true, false, false]);
  });
});
