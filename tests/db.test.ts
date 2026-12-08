import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

const root = join(__dirname, "..");
let db: PGlite;
const W = "jesse-cook-warszawa-2027";
const N = "jesse-cook-wroclaw-2027";

async function seatIds(slug: string, n: number, where = "true") {
  const r = await db.query<{ seat_id: number }>(`select seat_id from event_seat_map($1) where state='available' and ${where} order by seat_id limit ${n}`, [slug]);
  return r.rows.map((x) => Number(x.seat_id));
}
async function hold(slug: string, ids: number[], holdId?: string) {
  const r = await db.query<{ hold_id: string }>(`select * from hold_seats($1, $2::bigint[], $3)`, [slug, ids, holdId ?? null]);
  return r.rows[0].hold_id;
}
const err = async (p: Promise<unknown>) => { try { await p; return "none"; } catch (e) { return (e as Error).message; } };

beforeAll(async () => {
  db = new PGlite();
  for (const f of readdirSync(join(root, "supabase/migrations")).sort()) await db.exec(readFileSync(join(root, "supabase/migrations", f), "utf8"));
  await db.exec(readFileSync(join(root, "supabase/seed.sql"), "utf8"));
}, 60000);

describe("dane sal", () => {
  it("ma wszystkie miejsca obu sal", async () => {
    const r = await db.query<{ slug: string; n: number }>(`select e.slug, count(*)::int n from event_seats es join events e on e.id=es.event_id group by 1 order by 1`);
    expect(r.rows).toEqual([{ slug: W, n: 1076 }, { slug: N, n: 1824 }]);
  });
  it("plan sali w jednym JSON ma wszystkie 1824 miejsca NFM", async () => {
    const r = await db.query<{ j: unknown[] }>(`select event_seat_state($1) j`, [N]);
    expect(r.rows[0].j).toHaveLength(1824);
  });
  it("chór we Wrocławiu jest na starcie zablokowany", async () => {
    const r = await db.query<{ n: number }>(`select count(*)::int n from event_seat_map($1) where section='Chór' and state='taken'`, [N]);
    expect(r.rows[0].n).toBe(269);
  });
});

describe("rezerwacje i zamówienia", () => {
  it("nie pozwala zarezerwować zajętego miejsca (wszystko albo nic)", async () => {
    const ids = await seatIds(W, 3);
    await hold(W, ids.slice(0, 2));
    expect(await err(hold(W, ids))).toContain("SEATS_UNAVAILABLE");
    const free = await db.query<{ n: number }>(`select count(*)::int n from event_seat_map($1) where seat_id = $2 and state='available'`, [W, ids[2]]);
    expect(free.rows[0].n).toBe(1);
  });

  it("ta sama rezerwacja może zmienić zestaw miejsc", async () => {
    const ids = await seatIds(W, 4);
    const h = await hold(W, ids.slice(0, 2));
    await hold(W, ids.slice(1, 4), h);
    const r = await db.query<{ seat_id: number }>(`select seat_id from event_seats where hold_id=$1 order by seat_id`, [h]);
    expect(r.rows.map((x) => Number(x.seat_id))).toEqual(ids.slice(1, 4));
  });

  it("odrzuca więcej niż limit miejsc i zablokowany chór", async () => {
    expect(await err(hold(W, await seatIds(W, 11)))).toContain("BAD_SEAT_COUNT");
    const chor = await db.query<{ seat_id: number }>(`select seat_id from event_seat_map($1) where section='Chór' limit 1`, [N]);
    expect(await err(hold(N, [Number(chor.rows[0].seat_id)]))).toContain("SEATS_UNAVAILABLE");
  });

  it("wygasła rezerwacja zwalnia miejsca dla innych", async () => {
    const ids = await seatIds(N, 2);
    const h = await hold(N, ids);
    await db.query(`update event_seats set hold_expires_at = now() - interval '1 minute' where hold_id=$1`, [h]);
    const h2 = await hold(N, ids);
    expect(h2).not.toBe(h);
    expect(await err(db.query(`select * from create_order($1,'a@b.pl','A B')`, [h]))).toContain("HOLD_EXPIRED");
  });

  it("pełna ścieżka: rezerwacja → zamówienie → płatność → bilety → skan", async () => {
    const ids = await seatIds(N, 2, "category='1'");
    const h = await hold(N, ids);
    const o = (await db.query<{ id: string; total_grosze: number; status: string }>(`select * from create_order($1,' Jan@Example.PL ','Jan Kowalski')`, [h])).rows[0];
    expect(o.total_grosze).toBe(2 * 23900);
    expect(await err(hold(N, ids, h))).toContain("HOLD_LOCKED");

    expect((await db.query<{ r: string }>(`select mark_order_paid($1) r`, [o.id])).rows[0].r).toBe("paid");
    expect((await db.query<{ r: string }>(`select mark_order_paid($1) r`, [o.id])).rows[0].r).toBe("already_paid");
    const t = await db.query<{ code: string }>(`select code from tickets where order_id=$1`, [o.id]);
    expect(t.rows).toHaveLength(2);
    expect(t.rows[0].code).toMatch(/^[0-9a-f]{64}$/);

    const sold = await db.query<{ n: number }>(`select count(*)::int n from event_seat_map($1) where seat_id = any($2::bigint[]) and state='taken'`, [N, ids]);
    expect(sold.rows[0].n).toBe(2);

    const scan = (c: string, slug = N) => db.query<{ result: string }>(`select * from scan_ticket($1,$2,'test')`, [c, slug]).then((r) => r.rows[0].result);
    expect(await scan(t.rows[0].code, W)).toBe("wrong_event");
    expect(await scan(t.rows[0].code)).toBe("ok");
    expect(await scan(t.rows[0].code)).toBe("used");
    expect(await scan("nieistnieje")).toBe("invalid");
  });

  it("spóźniona płatność za miejsca sprzedane innym = konflikt, bez biletów", async () => {
    const ids = await seatIds(W, 1);
    const h = await hold(W, ids);
    const o = (await db.query<{ id: string }>(`select * from create_order($1,'x@y.pl','X Y')`, [h])).rows[0];
    await db.query(`update orders set expires_at = now() - interval '1 minute' where id=$1`, [o.id]);
    const h2 = await hold(W, ids); // wygasa zamówienie, miejsce wraca do puli i bierze je ktoś inny
    const o2 = (await db.query<{ id: string }>(`select * from create_order($1,'z@y.pl','Z Y')`, [h2])).rows[0];
    expect((await db.query<{ r: string }>(`select mark_order_paid($1) r`, [o2.id])).rows[0].r).toBe("paid");
    expect((await db.query<{ r: string }>(`select mark_order_paid($1) r`, [o.id])).rows[0].r).toBe("conflict");
    expect((await db.query<{ n: number }>(`select count(*)::int n from tickets where order_id=$1`, [o.id])).rows[0].n).toBe(0);
  });

  it("nieudana płatność zwalnia miejsca", async () => {
    const ids = await seatIds(W, 2);
    const h = await hold(W, ids);
    const o = (await db.query<{ id: string }>(`select * from create_order($1,'f@y.pl','F Y')`, [h])).rows[0];
    expect((await db.query<{ r: string }>(`select mark_order_failed($1,'cancelled') r`, [o.id])).rows[0].r).toBe("cancelled");
    expect((await db.query<{ n: number }>(`select count(*)::int n from event_seat_map($1) where seat_id = any($2::bigint[]) and state='available'`, [W, ids])).rows[0].n).toBe(2);
  });
});
