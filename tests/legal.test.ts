import { describe, expect, it } from "vitest";
import { mergedPolityka, mergedRegulamin } from "../src/content/merged";
import { REGULAMIN_HTML } from "../src/content/regulamin";
import { POLITYKA_HTML } from "../src/content/polityka";

describe("regulamin i polityka po połączeniu domen", () => {
  it("polityka wymienia InPost i kuriera", () => {
    const html = mergedPolityka(POLITYKA_HTML);
    expect(html).toContain('id="dostawa"');
    expect(html).toContain("InPost sp. z o.o.");
    expect(html).toContain("firma kurierska");
  });
  it.each([["regulamin", mergedRegulamin(REGULAMIN_HTML)], ["polityka", mergedPolityka(POLITYKA_HTML)]])("%s nie wskazuje starej subdomeny, a e-mail zostaje", (_, html) => {
    expect(html).not.toContain("bilety.elfandango.pl");
    expect(html).toContain("bilety@elfandango.pl");
    expect(html).toContain("elfandango.pl</");
  });
});
