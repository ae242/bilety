import { describe, expect, it } from "vitest";
import { applyEdit, ArticleEdit } from "../src/lib/article-edit";
import { DRAFTS } from "../src/content/artykuly";

const data = (d: (typeof DRAFTS)[number]) => ({ title: d.title, seoTitle: d.seoTitle ?? "", lead: d.lead, keywords: d.keywords, image: d.image, body: d.body });

describe("edycja artykułów", () => {
  it("wszystkie obecne szkice przechodzą walidację edytora", () => {
    for (const d of DRAFTS) expect(ArticleEdit.safeParse(data(d)).error?.issues, d.slug).toBeUndefined();
  });
  it("nakłada poprawkę i ustawia datę aktualizacji po publikacji", () => {
    const a = { ...DRAFTS[0], published: "2026-12-10T08:00:00Z", updated: undefined };
    const out = applyEdit(a, { data: { ...data(DRAFTS[0]), title: "Nowy tytuł" }, updated_at: "2026-12-11T08:00:00Z" });
    expect(out.title).toBe("Nowy tytuł");
    expect(out.updated).toBe("2026-12-11T08:00:00Z");
    expect(out.slug).toBe(a.slug);
  });
  it("odrzuca niebezpieczne linki i obce zdjęcia, a błędny wpis zostawia oryginał", () => {
    const base = data(DRAFTS[0]);
    for (const href of ["javascript:alert(1)", "//zly.pl", "http://zly.pl"]) expect(ArticleEdit.safeParse({ ...base, body: [{ promo: { text: "a", label: "b", href } }] }).success, href).toBe(false);
    expect(ArticleEdit.safeParse({ ...base, image: { src: "https://zly.pl/x.jpg", w: 1, h: 1, alt: "a", caption: "b" } }).success).toBe(false);
    const a = { ...DRAFTS[0], published: "2026-12-10T08:00:00Z" };
    expect(applyEdit(a, { data: { title: "" }, updated_at: "2026-12-11T08:00:00Z" })).toBe(a);
  });
});
