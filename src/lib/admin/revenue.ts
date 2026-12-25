/** Symulacja przychodu: pula = wszystkie miejsca kategorii bez zablokowanych, ceny z aktualnego cennika. */
export type RevenueRow = { code: string; name: string; price: number; pool: number; sold: number; blocked: number };

/** Ile biletów kategorii będzie sprzedanych przy danym % puli (nigdy mniej niż już sprzedano). */
export const soldAt = (r: RevenueRow, pct: number) => Math.max(r.sold, Math.round((r.pool * Math.min(100, Math.max(0, pct))) / 100));

export function revenueTotals(rows: RevenueRow[], pct: (r: RevenueRow) => number) {
  return rows.reduce((t, r) => {
    const n = soldAt(r, pct(r));
    return { pool: t.pool + r.pool, sold: t.sold + r.sold, max: t.max + r.pool * r.price, tickets: t.tickets + n, revenue: t.revenue + n * r.price };
  }, { pool: 0, sold: 0, max: 0, tickets: 0, revenue: 0 });
}
