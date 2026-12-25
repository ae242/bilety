import { adminEvents, eventStats } from "@/lib/admin/data";
import { db } from "@/lib/db";
import { dateLong, time } from "@/lib/format";
import RevenueSim, { type SimEvent } from "@/components/admin/RevenueSim";

export const metadata = { title: "Przychód" };
export const dynamic = "force-dynamic";

/** Miejsca zablokowane (poza pulami grup i bileterii) wg kategorii – nie są na sprzedaż. Czytane stronami po 1000. */
async function blockedByCategory(eventId: string) {
  const out: Record<string, number> = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from("event_seats").select("category:price_categories(code),allocation:allocations(kind)")
      .eq("event_id", eventId).eq("status", "blocked").order("seat_id").range(from, from + 999);
    if (error) throw error;
    const rows = data as unknown as { category: { code: string }; allocation: { kind: string } | null }[];
    for (const r of rows) if (!r.allocation || r.allocation.kind === "blocked") out[r.category.code] = (out[r.category.code] ?? 0) + 1;
    if (rows.length < 1000) return out;
  }
}

export default async function RevenuePage() {
  const events = await adminEvents();
  const data: SimEvent[] = await Promise.all(events.map(async (e) => {
    const [s, blocked] = await Promise.all([eventStats(e.id), blockedByCategory(e.id)]);
    return {
      id: e.id, title: e.title, when: `${dateLong(e.starts_at)}, ${time(e.starts_at)} · ${e.venue.name}`,
      priceChange: !!e.price_change_at && new Date(e.price_change_at).getTime() > Date.now(),
      collected: s.revenue_online + s.revenue_group + s.partner_revenue,
      rows: s.by_category.map((c) => ({ code: c.code, name: c.name, price: c.price, sold: c.sold, blocked: blocked[c.code] ?? 0, pool: c.capacity - (blocked[c.code] ?? 0) })),
    };
  }));
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Przychód</h1>
          <p style={{ maxWidth: 760 }}>Ile można zarobić na biletach z każdej kategorii. Ustaw procent sprzedaży, żeby zobaczyć szacunek dla koncertu.</p>
        </div>
      </div>
      <RevenueSim events={data} />
    </>
  );
}
