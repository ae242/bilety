import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { ticketsPdf } from "@/lib/pdf";
import type { OrderView } from "@/lib/data";

const order: OrderView = {
  id: "3f1c2a90-1111-2222-3333-444455556666", public_token: "a".repeat(64), status: "paid", email: "jan@example.pl", full_name: "Jan Kowalski",
  total_grosze: 47800, provider: "mollie", provider_payment_id: "tr_test", created_at: "2027-09-01T10:00:00Z", paid_at: "2027-09-01T10:02:00Z", emailed_at: null,
  event: { slug: "jesse-cook-wroclaw-2027", title: "Jesse Cook – Wrocław", starts_at: "2027-11-28T18:00:00Z", doors_at: "2027-11-28T17:00:00Z",
    venue: { name: "Narodowe Forum Muzyki", hall: "Sala Główna", street: "plac Wolności 1", postal_code: "50-071", city: "Wrocław" } },
  items: [
    { seat_id: 1, category_name: "Kategoria 1", price_grosze: 23900, seat: { section: "Parter", row_label: "VII", number: 12 } },
    { seat_id: 2, category_name: "Kategoria 1", price_grosze: 23900, seat: { section: "Balkon 2 · strona prawa", row_label: "P", number: 41 } },
  ],
  tickets: [{ id: "t1", code: "0123456789abcdef".repeat(4), seat_id: 1, status: "valid" }, { id: "t2", code: "fedcba9876543210".repeat(4), seat_id: 2, status: "valid" }],
};

describe("bilety PDF", () => {
  it("tworzy stronę na każdy bilet, z polskimi znakami", async () => {
    const bytes = await ticketsPdf(order);
    writeFileSync("/tmp/bilety-test.pdf", bytes);
    expect(Buffer.from(bytes).subarray(0, 4).toString()).toBe("%PDF");
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
  });
});
