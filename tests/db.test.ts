import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { COLLECTOR_FEE_GROSZE } from "../src/lib/collector";
import { formatAccount, parseAccount } from "../src/lib/bank";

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
  it("ma wszystkie miejsca obu sal (i 200 wejściówek na Resteckiego)", async () => {
    const r = await db.query<{ slug: string; n: number }>(`select e.slug, count(*)::int n from event_seats es join events e on e.id=es.event_id group by 1 order by 1`);
    expect(r.rows).toEqual([{ slug: W, n: 1076 }, { slug: N, n: 1824 }, { slug: "piotr-restecki-wroclaw-2027", n: 200 }]);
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

describe("panel: przydziały, grupy, pule, anulowanie", () => {
  const eventId = async (slug: string) => (await db.query<{ id: string }>(`select id from events where slug=$1`, [slug])).rows[0].id;
  async function alloc(slug: string, kind: string, extra: Record<string, unknown> = {}) {
    const cols = ["event_id", "kind", "name", ...Object.keys(extra)];
    const vals = [await eventId(slug), kind, `test ${kind}`, ...Object.values(extra)];
    const r = await db.query<{ id: string }>(`insert into allocations (${cols.join(",")}) values (${cols.map((_, i) => `$${i + 1}`).join(",")}) returning id`, vals);
    return r.rows[0].id;
  }
  const n = async (sql: string, p: unknown[] = []) => (await db.query<{ n: number }>(sql, p)).rows[0].n;

  it("migracja przeniosła zablokowany chór do przydziału „Blokada”", async () => {
    expect(await n(`select count(*)::int n from event_seats es join allocations a on a.id=es.allocation_id where a.kind='blocked' and es.event_id=(select id from events where slug=$1)`, [N])).toBe(269);
  });

  it("numer zamówienia (ref) to pierwsze 8 znaków id wielkimi literami", async () => {
    const r = await db.query<{ ok: boolean }>(`select bool_and(ref = upper(substr(id::text,1,8))) ok from orders`);
    expect(r.rows[0].ok).toBe(true);
  });

  it("pula bileterii: wszystko albo nic, znika ze sprzedaży, sprzedane zostają przy zwrocie", async () => {
    const p = await alloc(W, "partner");
    const ids = await seatIds(W, 4);
    const taken = await seatIds(W, 1);
    await hold(W, taken);
    expect(await err(db.query(`select admin_allocate_seats($1,$2::bigint[])`, [p, [...ids, taken[0]]]))).toContain("SEATS_UNAVAILABLE");
    expect(await n(`select count(*)::int n from event_seats where allocation_id=$1`, [p])).toBe(0);

    const free = await seatIds(W, 4);
    expect(await n(`select admin_allocate_seats($1,$2::bigint[]) n`, [p, free])).toBe(4);
    expect(await err(hold(W, [free[0]]))).toContain("SEATS_UNAVAILABLE");
    expect(await n(`select admin_mark_ext_sold($1,$2::bigint[],true) n`, [p, free.slice(0, 2)])).toBe(2);

    expect(await n(`select admin_release_seats($1, null) n`, [p])).toBe(2);
    expect(await n(`select count(*)::int n from event_seats where allocation_id=$1 and ext_sold`, [p])).toBe(2);
    expect((await db.query<{ status: string }>(`select status from allocations where id=$1`, [p])).rows[0].status).toBe("active");

    const st = (await db.query<{ j: { partner: number; partner_sold: number } }>(`select admin_event_stats($1) j`, [await eventId(W)])).rows[0].j;
    expect(st.partner).toBeGreaterThanOrEqual(2);
    expect(st.partner_sold).toBeGreaterThanOrEqual(2);
  });

  it("grupa: potwierdzenie wystawia bilety z rabatem, anulowanie zwalnia miejsca", async () => {
    const g = await alloc(N, "group", { discount_pct: 10 });
    const ids = await seatIds(N, 3, "category='1'");
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [g, ids]);
    expect(await err(db.query(`select admin_confirm_group($1)`, [g]))).toContain("CONTACT_REQUIRED");
    await db.query(`update allocations set contact_name='Szkoła 5', contact_email='Szkola@Example.pl' where id=$1`, [g]);
    expect(await err(db.query(`select admin_confirm_group($1)`, [g]))).toContain("PAYMENT_REQUIRED");
    await db.query(`update allocations set paid=true where id=$1`, [g]);
    const orderId = (await db.query<{ id: string }>(`select admin_confirm_group($1) id`, [g])).rows[0].id;
    const o = (await db.query<{ total_grosze: number; status: string; source: string; email: string }>(`select * from orders where id=$1`, [orderId])).rows[0];
    expect(o).toMatchObject({ status: "paid", source: "group", email: "szkola@example.pl", total_grosze: 3 * 21510 });
    expect(await n(`select count(*)::int n from tickets where order_id=$1 and status='valid'`, [orderId])).toBe(3);
    expect(await err(db.query(`select admin_allocate_seats($1,$2::bigint[])`, [g, await seatIds(N, 1)]))).toContain("ALLOCATION_LOCKED");

    expect((await db.query<{ r: string }>(`select admin_cancel_order($1,'cancelled') r`, [orderId])).rows[0].r).toBe("cancelled");
    expect(await n(`select count(*)::int n from tickets where order_id=$1 and status='void'`, [orderId])).toBe(3);
    expect(await n(`select count(*)::int n from event_seat_map($1) where seat_id = any($2::bigint[]) and state='available'`, [N, ids])).toBe(3);
    expect((await db.query<{ status: string }>(`select status from allocations where id=$1`, [g])).rows[0].status).toBe("released");
    expect((await db.query<{ r: string }>(`select admin_cancel_order($1,'refunded') r`, [orderId])).rows[0].r).toBe("refunded");
  });

  it("zaproszenia (rabat 100%) dają bilety za 0 zł", async () => {
    const g = await alloc(W, "group", { discount_pct: 100, contact_name: "Gość", contact_email: "g@x.pl" });
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [g, await seatIds(W, 2)]);
    const id = (await db.query<{ id: string }>(`select admin_confirm_group($1) id`, [g])).rows[0].id;
    expect(await n(`select total_grosze n from orders where id=$1`, [id])).toBe(0);
  });

  it("wstępna rezerwacja grupowa po terminie wraca do sprzedaży", async () => {
    const g = await alloc(N, "group", { option_until: new Date(Date.now() - 60000).toISOString() });
    const ids = await seatIds(N, 2);
    await db.query(`update event_seats set status='blocked', allocation_id=$1 where seat_id = any($2::bigint[])`, [g, ids]);
    await db.query(`select expire_stale_orders()`);
    expect(await n(`select count(*)::int n from event_seat_map($1) where seat_id = any($2::bigint[]) and state='available'`, [N, ids])).toBe(2);
    expect((await db.query<{ status: string }>(`select status from allocations where id=$1`, [g])).rows[0].status).toBe("released");
  });

  it("anulowanie zamówienia online unieważnia bilety; oczekującego nie można anulować", async () => {
    const ids = await seatIds(W, 1);
    const o = (await db.query<{ id: string }>(`select * from create_order($1,'c@c.pl','C C')`, [await hold(W, ids)])).rows[0];
    expect(await err(db.query(`select admin_cancel_order($1,'cancelled')`, [o.id]))).toContain("ORDER_NOT_CANCELLABLE");
    await db.query(`select mark_order_paid($1)`, [o.id]);
    await db.query(`select admin_cancel_order($1,'refunded')`, [o.id]);
    expect(await n(`select count(*)::int n from tickets where order_id=$1 and status='void'`, [o.id])).toBe(1);
    expect(await n(`select count(*)::int n from event_seat_map($1) where seat_id=$2 and state='available'`, [W, ids[0]])).toBe(1);
  });

  it("plan sali panelu i lista przydziałów", async () => {
    const st = (await db.query<{ j: unknown[][] }>(`select admin_seat_state($1) j`, [await eventId(N)])).rows[0].j;
    expect(st).toHaveLength(1824);
    const states = new Set(st.map((r) => r[8]));
    expect(states.has("a") && states.has("b")).toBe(true);
    const list = (await db.query<{ j: { seats: number; event_slug: string }[] }>(`select admin_allocations('partner') j`)).rows[0].j;
    expect(list[0].event_slug).toBe(W);
  });
});

describe("panel: edycja pozycji", () => {
  const n = async (sql: string, p: unknown[] = []) => (await db.query<{ n: number }>(sql, p)).rows[0].n;
  const eventId = async (slug: string) => (await db.query<{ id: string }>(`select id from events where slug=$1`, [slug])).rows[0].id;
  async function paidOrder(slug: string, ids: number[]) {
    const o = (await db.query<{ id: string }>(`select * from create_order($1,'e@e.pl','E E')`, [await hold(slug, ids)])).rows[0];
    await db.query(`select mark_order_paid($1)`, [o.id]);
    return o.id;
  }
  const valid = (o: string) => n(`select count(*)::int n from tickets where order_id=$1 and status='valid'`, [o]);
  const state = async (slug: string, id: number) => (await db.query<{ state: string }>(`select state from event_seat_map($1) where seat_id=$2`, [slug, id])).rows[0].state;

  it("zamiana miejsca: nowy bilet, stare miejsce wolne, cena zostaje albo przeliczona", async () => {
    const [a] = await seatIds(N, 1, "category='1'");
    const [b] = await seatIds(N, 1, "category='3'");
    const o = await paidOrder(N, [a]);
    const oldCode = (await db.query<{ code: string }>(`select code from tickets where order_id=$1`, [o])).rows[0].code;
    const r = (await db.query<{ j: { old_price: number; new_price: number; total: number } }>(`select admin_move_seat($1,$2,$3,false) j`, [o, a, b])).rows[0].j;
    expect(r).toMatchObject({ old_price: 23900, new_price: 23900, total: 23900 });
    expect(await state(N, a)).toBe("available");
    expect(await state(N, b)).toBe("taken");
    expect(await valid(o)).toBe(1);
    expect((await db.query<{ status: string }>(`select status from tickets where code=$1`, [oldCode])).rows[0].status).toBe("void");
    const [c] = await seatIds(N, 1, "category='1'");
    const r2 = (await db.query<{ j: { new_price: number; total: number } }>(`select admin_move_seat($1,$2,$3,true) j`, [o, b, c])).rows[0].j;
    expect(r2).toMatchObject({ new_price: 23900, total: 23900 });
    const [taken] = await seatIds(N, 1);
    await hold(N, [taken]);
    expect(await err(db.query(`select admin_move_seat($1,$2,$3,false)`, [o, c, taken]))).toContain("SEATS_UNAVAILABLE");
  });

  it("zamiana miejsca nie działa dla wykorzystanego biletu", async () => {
    const [a, b] = await seatIds(W, 2);
    const o = await paidOrder(W, [a]);
    const code = (await db.query<{ code: string }>(`select code from tickets where order_id=$1`, [o])).rows[0].code;
    await db.query(`select * from scan_ticket($1,$2,'t')`, [code, W]);
    expect(await err(db.query(`select admin_move_seat($1,$2,$3,false)`, [o, a, b]))).toContain("TICKET_USED");
  });

  it("anulowanie pojedynczych biletów zwraca kwotę i miejsca; ostatni anuluje zamówienie", async () => {
    const ids = await seatIds(N, 3, "category='1'");
    const o = await paidOrder(N, ids);
    const r = (await db.query<{ j: Record<string, unknown> }>(`select admin_cancel_items($1,$2::bigint[],'cancelled') j`, [o, ids.slice(0, 2)])).rows[0].j;
    expect(r).toMatchObject({ cancelled: 2, refund: 2 * 23900, total: 23900, left: 1, status: "paid" });
    expect(await valid(o)).toBe(1);
    expect(await state(N, ids[0])).toBe("available");
    expect(await err(db.query(`select admin_cancel_items($1,$2::bigint[])`, [o, [ids[0]]]))).toContain("ITEM_NOT_FOUND");
    const r2 = (await db.query<{ j: Record<string, unknown> }>(`select admin_cancel_items($1,$2::bigint[],'refunded') j`, [o, [ids[2]]])).rows[0].j;
    expect(r2).toMatchObject({ left: 0, status: "refunded" });
    expect((await db.query<{ status: string }>(`select status from orders where id=$1`, [o])).rows[0].status).toBe("refunded");
  });

  it("potwierdzona grupa: dodanie miejsc wystawia bilety, rabat przelicza ceny, usunięcie miejsca", async () => {
    const g = (await db.query<{ id: string }>(`insert into allocations (event_id,kind,name,contact_name,contact_email,discount_pct,paid) values ($1,'group','edycja','K','k@k.pl',10,true) returning id`, [await eventId(N)])).rows[0].id;
    const ids = await seatIds(N, 2, "category='1'");
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [g, ids]);
    const o = (await db.query<{ id: string }>(`select admin_confirm_group($1) id`, [g])).rows[0].id;
    const more = await seatIds(N, 2, "category='1'");
    expect(await n(`select admin_group_add_seats($1,$2::bigint[]) n`, [g, more])).toBe(2);
    expect(await valid(o)).toBe(4);
    expect(await n(`select total_grosze n from orders where id=$1`, [o])).toBe(4 * 21510);
    expect(await n(`select count(*)::int n from event_seats where allocation_id=$1 and status='sold'`, [g])).toBe(4);

    expect(await n(`select admin_group_set_discount($1, 100) n`, [g])).toBe(0);
    expect(await n(`select admin_group_set_discount($1, 0) n`, [g])).toBe(4 * 23900);

    await db.query(`select admin_cancel_items($1,$2::bigint[])`, [o, [more[0]]]);
    expect(await valid(o)).toBe(3);
    expect(await n(`select total_grosze n from orders where id=$1`, [o])).toBe(3 * 23900);
    expect((await db.query<{ status: string }>(`select status from allocations where id=$1`, [g])).rows[0].status).toBe("confirmed");
    expect(await err(db.query(`select admin_group_add_seats($1,$2::bigint[])`, [g, [ids[0]]]))).toContain("SEATS_UNAVAILABLE");
  });
});

describe("panel: usuwanie", () => {
  const n = async (sql: string, p: unknown[] = []) => (await db.query<{ n: number }>(sql, p)).rows[0].n;
  const eventId = async (slug: string) => (await db.query<{ id: string }>(`select id from events where slug=$1`, [slug])).rows[0].id;
  const newAlloc = async (kind: string) => (await db.query<{ id: string }>(`insert into allocations (event_id,kind,name,contact_name,contact_email,paid) values ($1,$2,'do usunięcia','X','x@x.pl',true) returning id`, [await eventId(W), kind])).rows[0].id;

  it("przydział bez sprzedaży: miejsca wracają, pozycja znika", async () => {
    const a = await newAlloc("blocked");
    const ids = await seatIds(W, 3);
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [a, ids]);
    expect(await n(`select admin_delete_allocation($1) n`, [a])).toBe(3);
    expect(await n(`select count(*)::int n from allocations where id=$1`, [a])).toBe(0);
    expect(await n(`select count(*)::int n from event_seat_map($1) where seat_id = any($2::bigint[]) and state='available'`, [W, ids])).toBe(3);
  });

  it("nie usuwa puli ze sprzedażą bileterii ani grupy z wystawionymi biletami", async () => {
    const p = await newAlloc("partner");
    const ids = await seatIds(W, 2);
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [p, ids]);
    await db.query(`select admin_mark_ext_sold($1,$2::bigint[],true)`, [p, [ids[0]]]);
    expect(await err(db.query(`select admin_delete_allocation($1)`, [p]))).toContain("ALLOCATION_HAS_SALES");
    const g = await newAlloc("group");
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [g, await seatIds(W, 1)]);
    const o = (await db.query<{ id: string }>(`select admin_confirm_group($1) id`, [g])).rows[0].id;
    expect(await err(db.query(`select admin_delete_allocation($1)`, [g]))).toContain("ALLOCATION_HAS_ORDER");
    await db.query(`select admin_cancel_order($1,'cancelled')`, [o]);
    expect(await err(db.query(`select admin_delete_allocation($1)`, [g]))).toContain("ALLOCATION_HAS_ORDER");
  });

  it("usuwa tylko wygasłe zamówienie bez biletów", async () => {
    const ids = await seatIds(W, 1);
    const o = (await db.query<{ id: string }>(`select * from create_order($1,'d@d.pl','D D')`, [await hold(W, ids)])).rows[0].id;
    expect(await err(db.query(`select admin_delete_order($1)`, [o]))).toContain("ORDER_NOT_DELETABLE");
    await db.query(`update orders set expires_at = now() - interval '1 minute' where id=$1`, [o]);
    await db.query(`select admin_delete_order($1)`, [o]);
    expect(await n(`select count(*)::int n from orders where id=$1`, [o])).toBe(0);
    expect(await n(`select count(*)::int n from event_seat_map($1) where seat_id=$2 and state='available'`, [W, ids[0]])).toBe(1);
    const paid = (await db.query<{ id: string }>(`select * from create_order($1,'p@p.pl','P P')`, [await hold(W, await seatIds(W, 1))])).rows[0].id;
    await db.query(`select mark_order_paid($1)`, [paid]);
    expect(await err(db.query(`select admin_delete_order($1)`, [paid]))).toContain("ORDER_NOT_DELETABLE");
  });

  it("usuwa anulowane zamówienie z unieważnionymi biletami, ale nie zwrócone ani zeskanowane", async () => {
    const ids = await seatIds(W, 1);
    const c = (await db.query<{ id: string }>(`select * from create_order($1,'c@c.pl','C C')`, [await hold(W, ids)])).rows[0].id;
    await db.query(`select mark_order_paid($1)`, [c]);
    await db.query(`select admin_cancel_order($1,'cancelled')`, [c]);
    expect(await n(`select count(*)::int n from tickets where order_id=$1`, [c])).toBeGreaterThan(0);
    await db.query(`select admin_delete_order($1)`, [c]);
    expect(await n(`select count(*)::int n from orders where id=$1`, [c])).toBe(0);
    expect(await n(`select count(*)::int n from tickets where order_id=$1`, [c])).toBe(0);
    expect(await n(`select count(*)::int n from event_seat_map($1) where seat_id=$2 and state='available'`, [W, ids[0]])).toBe(1);

    const r = (await db.query<{ id: string }>(`select * from create_order($1,'r@r.pl','R R')`, [await hold(W, await seatIds(W, 1))])).rows[0].id;
    await db.query(`select mark_order_paid($1)`, [r]);
    await db.query(`select admin_cancel_order($1,'refunded')`, [r]);
    expect(await err(db.query(`select admin_delete_order($1)`, [r]))).toContain("ORDER_NOT_DELETABLE");

    const u = (await db.query<{ id: string }>(`select * from create_order($1,'u@u.pl','U U')`, [await hold(W, await seatIds(W, 1))])).rows[0].id;
    await db.query(`select mark_order_paid($1)`, [u]);
    await db.query(`update tickets set used_at = now() where order_id=$1`, [u]);
    await db.query(`select admin_cancel_order($1,'cancelled')`, [u]);
    expect(await err(db.query(`select admin_delete_order($1)`, [u]))).toContain("ORDER_NOT_DELETABLE");
  });
});

describe("kolejność wdrożenia produkcyjnego (seed przed migracją panelu)", () => {
  it("migracja panelu przenosi istniejące blokady do przydziału", async () => {
    const p = new PGlite();
    const files = readdirSync(join(root, "supabase/migrations")).sort();
    await p.exec(readFileSync(join(root, "supabase/migrations", files[0]), "utf8"));
    await p.exec(readFileSync(join(root, "supabase/seed.sql"), "utf8"));
    for (const f of files.slice(1)) await p.exec(readFileSync(join(root, "supabase/migrations", f), "utf8"));
    const r = await p.query<{ n: number }>(`select count(*)::int n from event_seats es join allocations a on a.id = es.allocation_id where a.kind = 'blocked'`);
    expect(r.rows[0].n).toBe(269);
    await p.close();
  }, 60000);
});

describe("plan sprzedaży", () => {
  const eventId = async (slug: string) => (await db.query<{ id: string }>(`select id from events where slug=$1`, [slug])).rows[0].id;

  it("zapis planu zastępuje poprzedni i ustawia start sprzedaży", async () => {
    const id = await eventId(W);
    const rows = [{ date: "2027-01-31", tickets: 200, revenue_grosze: 3600000, note: "start" }, { date: "2027-11-30", tickets: 950, revenue_grosze: 17000000 }];
    expect((await db.query<{ n: number }>(`select admin_save_plan($1,'2026-12-08',$2::jsonb) n`, [id, JSON.stringify(rows)])).rows[0].n).toBe(2);
    expect((await db.query<{ n: number }>(`select admin_save_plan($1,'2026-12-10',$2::jsonb) n`, [id, JSON.stringify(rows.slice(1))])).rows[0].n).toBe(1);
    const p = await db.query<{ target_date: string; tickets: number }>(`select target_date::text, tickets from sales_plan where event_id=$1`, [id]);
    expect(p.rows).toEqual([{ target_date: "2027-11-30", tickets: 950 }]);
    expect((await db.query<{ s: string }>(`select sales_start::text s from events where id=$1`, [id])).rows[0].s).toBe("2026-12-10");
  });

  it("sprzedaż dzienna liczy online, grupy i bileterie (z datą sprzedaży partnera)", async () => {
    const id = await eventId(N);
    const ids = await seatIds(N, 1, "category='2'");
    const o = (await db.query<{ id: string }>(`select * from create_order($1,'p@p.pl','P P')`, [await hold(N, ids)])).rows[0];
    await db.query(`select mark_order_paid($1)`, [o.id]);
    const pool = (await db.query<{ id: string }>(`insert into allocations (event_id,kind,name) values ($1,'partner','eBilet') returning id`, [id])).rows[0].id;
    const ps = await seatIds(N, 3, "category='3'");
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [pool, ps]);
    expect((await db.query<{ n: number }>(`select admin_mark_ext_sold($1,$2::bigint[],true) n`, [pool, ps.slice(0, 2)])).rows[0].n).toBe(2);
    expect((await db.query<{ n: number }>(`select admin_mark_ext_sold($1,$2::bigint[],true) n`, [pool, ps.slice(0, 2)])).rows[0].n).toBe(0);
    const days = (await db.query<{ j: { ch: string; t: number; r: number }[] }>(`select admin_sales_daily($1) j`, [id])).rows[0].j;
    const by = (ch: string) => days.filter((d) => d.ch === ch).reduce((a, d) => ({ t: a.t + d.t, r: a.r + d.r }), { t: 0, r: 0 });
    expect(by("partner")).toEqual({ t: 2, r: 2 * 15900 });
    expect(by("online").t).toBeGreaterThanOrEqual(1);
    await db.query(`select admin_mark_ext_sold($1,$2::bigint[],false)`, [pool, ps.slice(0, 1)]);
    expect((await db.query<{ n: number }>(`select count(*)::int n from event_seats where allocation_id=$1 and ext_sold_at is not null`, [pool])).rows[0].n).toBe(1);
  });
});

describe("test A/B wyglądu", () => {
  it("liczy odwiedziny i rezerwacje oraz przypisuje zamówienia do wariantu", async () => {
    for (let i = 0; i < 3; i++) await db.query(`select track_theme('pantone','visitor')`);
    await db.query(`select track_theme('light','visitor')`);
    await db.query(`select track_theme('pantone','hold')`);
    expect(await err(db.query(`select track_theme('neon','visitor')`))).not.toBe("none");

    const ids = await seatIds(W, 2, "category='1'");
    const o = (await db.query<{ id: string }>(`select * from create_order($1,'ab@x.pl','A B')`, [await hold(W, ids)])).rows[0];
    await db.query(`update orders set ab_variant='pantone', theme='dark' where id=$1`, [o.id]);
    await db.query(`select mark_order_paid($1)`, [o.id]);

    const r = (await db.query<{ j: { variant: string; visitors: number; holds: number; orders: number; tickets: number; revenue: number; theme_orders: number }[] }>(`select admin_theme_report() j`)).rows[0].j;
    expect(r.map((x) => x.variant)).toEqual(["light", "pantone", "dark"]);
    const p = r.find((x) => x.variant === "pantone")!;
    expect(p).toMatchObject({ visitors: 3, holds: 1, orders: 1, tickets: 2, revenue: 2 * 23900, theme_orders: 0 });
    expect(r.find((x) => x.variant === "dark")!.theme_orders).toBe(1);
    expect(r.find((x) => x.variant === "light")!.visitors).toBe(1);
  });
});

describe("tryb „sprzedaż wkrótce”", () => {
  it("zamknięta sprzedaż blokuje rezerwacje; przełącznik w panelu otwiera ją i pokazuje ceny", async () => {
    const id = (await db.query<{ id: string }>(`select id from events where slug=$1`, [W])).rows[0].id;
    const f = (o: boolean | null, s: boolean | null) => db.query<{ j: { sales_open: boolean; show_prices: boolean } }>(`select admin_set_event_flags($1,$2,$3) j`, [id, o, s]).then((r) => r.rows[0].j);
    expect(await f(false, false)).toEqual({ sales_open: false, show_prices: false });
    expect(await err(hold(W, await seatIds(W, 1)))).toContain("SALES_CLOSED");
    expect(await f(null, true)).toEqual({ sales_open: false, show_prices: true });
    expect(await f(true, null)).toEqual({ sales_open: true, show_prices: true });
    expect(await err(hold(W, await seatIds(W, 1)))).toBe("none");
  });
});

describe("bilety nienumerowane (Restecki, Mleczarnia)", () => {
  const R = "piotr-restecki-wroclaw-2027";
  const n = async (sql: string, p: unknown[] = []) => (await db.query<{ n: number }>(sql, p)).rows[0].n;
  const rid = async () => (await db.query<{ id: string }>(`select id from events where slug=$1`, [R])).rows[0].id;
  const holdGa = (qty: number, hold: string | null = null) =>
    db.query<{ hold_id: string; seat_ids: number[] }>(`select * from hold_ga($1,$2,$3)`, [R, qty, hold]).then((r) => r.rows[0]);

  it("200 wejściówek po 79 zł, sprzedaż wkrótce, koniec online przed dniem koncertu", async () => {
    expect(await n(`select count(*)::int n from event_seat_map($1)`, [R])).toBe(200);
    const e = (await db.query<{ sales_open: boolean; show_prices: boolean; series: string; sales_end: Date }>(`select sales_open,show_prices,series,sales_end from events where slug=$1`, [R])).rows[0];
    expect(e).toMatchObject({ sales_open: false, show_prices: true, series: "restecki" });
    expect(new Date(e.sales_end).toISOString()).toBe("2027-02-20T23:00:00.000Z");
    expect(await n(`select price_grosze n from price_categories where event_id=$1`, [await rid()])).toBe(7900);
    expect(await err(holdGa(2))).toContain("SALES_CLOSED");
  });

  it("rezerwacja po liczbie, zmiana liczby, zamówienie i bilety jak przy miejscach numerowanych", async () => {
    await db.query(`update events set sales_open = true where slug=$1`, [R]);
    const h = await holdGa(3);
    expect(h.seat_ids).toHaveLength(3);
    const h2 = await holdGa(2, h.hold_id);
    expect(h2.seat_ids).toHaveLength(2);
    expect(await n(`select count(*)::int n from event_seat_map($1) where state='taken'`, [R])).toBe(2);
    const o = (await db.query<{ id: string; total_grosze: number }>(`select * from create_order($1,'r@r.pl','R R')`, [h.hold_id])).rows[0];
    expect(o.total_grosze).toBe(2 * 7900);
    await db.query(`select mark_order_paid($1)`, [o.id]);
    expect(await n(`select count(*)::int n from tickets where order_id=$1 and status='valid'`, [o.id])).toBe(2);
    expect(await err(holdGa(11))).toContain("BAD_SEAT_COUNT");
    expect(await err(db.query(`select * from hold_ga('jesse-cook-wroclaw-2027',1,null)`))).toContain("INVALID_INPUT");
  });

  it("wyprzedane: nie da się zarezerwować więcej niż zostało; pula bileterii po liczbie", async () => {
    const id = await rid();
    const p = (await db.query<{ id: string }>(`insert into allocations (event_id,kind,name) values ($1,'partner','Biletyna') returning id`, [id])).rows[0].id;
    const ids = (await db.query<{ a: number[] }>(`select admin_free_ga($1, 50) a`, [id])).rows[0].a;
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [p, ids]);
    const sold = (await db.query<{ a: number[] }>(`select admin_alloc_ga($1, 20, false) a`, [p])).rows[0].a;
    await db.query(`select admin_mark_ext_sold($1,$2::bigint[],true)`, [p, sold]);
    expect(await n(`select count(*)::int n from event_seats where allocation_id=$1 and ext_sold`, [p])).toBe(20);
    const free = await n(`select count(*)::int n from event_seat_map($1) where state='available'`, [R]);
    expect(free).toBe(200 - 2 - 50);
    expect(await err(db.query(`select admin_free_ga($1, $2)`, [id, free + 1]))).toContain("SEATS_UNAVAILABLE");
  });

  it("po końcu sprzedaży online rezerwacja jest zamknięta", async () => {
    await db.query(`update events set sales_end = now() - interval '1 minute' where slug=$1`, [R]);
    expect(await err(holdGa(1))).toContain("SALES_CLOSED");
    await db.query(`update events set sales_open = false, sales_end = '2027-02-21T00:00:00+01:00' where slug=$1`, [R]);
  });
});

describe("okno sprzedaży i zaplanowana zmiana ceny", () => {
  const R = "piotr-restecki-wroclaw-2027";
  const n = async (sql: string, p: unknown[] = []) => (await db.query<{ n: number }>(sql, p)).rows[0].n;
  const rid = async () => (await db.query<{ id: string }>(`select id from events where slug=$1`, [R])).rows[0].id;
  const holdGa = (qty: number) => db.query<{ hold_id: string }>(`select * from hold_ga($1,$2,null)`, [R, qty]).then((r) => r.rows[0]);

  it("przed początkiem sprzedaży rezerwacja jest zamknięta, po – otwarta", async () => {
    await db.query(`update events set sales_open = true, sales_end = null, sales_from = now() + interval '1 hour' where slug=$1`, [R]);
    expect(await err(holdGa(1))).toContain("SALES_CLOSED");
    await db.query(`update events set sales_from = now() - interval '1 minute' where slug=$1`, [R]);
    expect((await holdGa(1)).hold_id).toBeTruthy();
  });

  it("nowa cena wchodzi po terminie; zamówienie liczy się po aktualnej cenie", async () => {
    const id = await rid();
    await db.query(`update price_categories set price_grosze = 7900, next_price_grosze = 9000 where event_id=$1`, [id]);
    await db.query(`update events set price_change_at = now() + interval '1 day' where id=$1`, [id]);
    expect(await n(`select apply_price_changes() n`)).toBe(0);
    expect(await n(`select price_grosze n from price_categories where event_id=$1`, [id])).toBe(7900);

    await db.query(`update events set price_change_at = now() - interval '1 second' where id=$1`, [id]);
    const h = await holdGa(1); // rezerwacja sama wprowadza zaległą zmianę ceny
    expect(await n(`select price_grosze n from price_categories where event_id=$1`, [id])).toBe(9000);
    expect(await n(`select count(*)::int n from price_categories where event_id=$1 and next_price_grosze is not null`, [id])).toBe(0);
    expect(await n(`select count(*)::int n from events where id=$1 and price_change_at is null`, [id])).toBe(1);
    const o = (await db.query<{ total_grosze: number }>(`select * from create_order($1,'p@p.pl','P P')`, [h.hold_id])).rows[0];
    expect(o.total_grosze).toBe(9000);
    await db.query(`update events set sales_open = false, sales_from = null, sales_end = '2027-02-21T00:00:00+01:00' where id=$1`, [id]);
    await db.query(`update price_categories set price_grosze = 7900 where event_id=$1`, [id]);
  });
});

describe("bilety ulgowe", () => {
  const R = "piotr-restecki-wroclaw-2027";
  const rid = async () => (await db.query<{ id: string }>(`select id from events where slug=$1`, [R])).rows[0].id;
  const holdGa = (qty: number) => db.query<{ hold_id: string; seat_ids: number[] }>(`select * from hold_ga($1,$2,null)`, [R, qty]).then((r) => r.rows[0]);

  it("ulga wyłączona albo bez ceny ulgowej – odrzucone", async () => {
    const id = await rid();
    await db.query(`update events set sales_open = true, sales_from = null, sales_end = null, reduced_enabled = false where id=$1`, [id]);
    const h = await holdGa(2);
    expect(await err(db.query(`select * from create_order($1,'u@u.pl','U U',null,false,$2)`, [h.hold_id, [h.seat_ids[0]]]))).toContain("REDUCED_UNAVAILABLE");
    await db.query(`update events set reduced_enabled = true where id=$1`, [id]);
    await db.query(`update price_categories set reduced_price_grosze = null where event_id=$1`, [id]);
    expect(await err(db.query(`select * from create_order($1,'u@u.pl','U U',null,false,$2)`, [h.hold_id, [h.seat_ids[0]]]))).toContain("REDUCED_UNAVAILABLE");
  });

  it("zamówienie z biletem ulgowym: cena ulgowa i typ w pozycji; obce miejsce odrzucone", async () => {
    const id = await rid();
    await db.query(`update events set reduced_enabled = true where id=$1`, [id]);
    await db.query(`update price_categories set price_grosze = 7900, reduced_price_grosze = 5900 where event_id=$1`, [id]);
    const h = await holdGa(2);
    expect(await err(db.query(`select * from create_order($1,'u@u.pl','U U',null,false,$2)`, [h.hold_id, [999999]]))).toContain("REDUCED_UNAVAILABLE");
    const o = (await db.query<{ id: string; total_grosze: number }>(`select * from create_order($1,'u@u.pl','U U',null,false,$2)`, [h.hold_id, [h.seat_ids[1]]])).rows[0];
    expect(o.total_grosze).toBe(7900 + 5900);
    const items = (await db.query<{ ticket_type: string; price_grosze: number }>(`select ticket_type, price_grosze from order_items where order_id=$1 order by price_grosze`, [o.id])).rows;
    expect(items).toEqual([{ ticket_type: "reduced", price_grosze: 5900 }, { ticket_type: "normal", price_grosze: 7900 }]);
    await db.query(`update events set sales_open = false, reduced_enabled = false, sales_end = '2027-02-21T00:00:00+01:00' where id=$1`, [id]);
    await db.query(`update price_categories set reduced_price_grosze = null where event_id=$1`, [id]);
  });
});

describe("data aktualizacji informacji o wydarzeniu", () => {
  const R = "piotr-restecki-wroclaw-2027";
  const at = async () => (await db.query<{ info_updated_at: string | null }>(`select info_updated_at from events where slug=$1`, [R])).rows[0].info_updated_at;

  it("zmiana sprzedaży lub ceny ustawia info_updated_at, inne pola nie", async () => {
    await db.query(`update events set info_updated_at = null where slug=$1`, [R]);
    await db.query(`update events set description = coalesce(description,'') || ' ' where slug=$1`, [R]);
    expect(await at()).toBeNull();
    await db.query(`update events set sales_open = not sales_open where slug=$1`, [R]);
    expect(await at()).not.toBeNull();
    await db.query(`update events set sales_open = not sales_open where slug=$1`, [R]);
    await db.query(`update events set info_updated_at = null where slug=$1`, [R]);
    expect(await at()).toBeNull();
    await db.query(`update price_categories set price_grosze = price_grosze + 100 where event_id = (select id from events where slug=$1)`, [R]);
    expect(await at()).not.toBeNull();
    await db.query(`update price_categories set price_grosze = price_grosze - 100 where event_id = (select id from events where slug=$1)`, [R]);
  });
});

describe("paragony i faktury (Firmino)", () => {
  const W2 = "jesse-cook-warszawa-2027";
  const newOrder = async () => {
    const [s] = await seatIds(W2, 1);
    return (await db.query<{ id: string }>(`select * from create_order($1,'f@f.pl','F F')`, [await hold(W2, [s])])).rows[0].id;
  };
  const claim = async (id: string) => (await db.query<{ r: string }>(`select claim_order_doc($1) r`, [id])).rows[0].r;
  const err = (p: Promise<unknown>) => p.then(() => "", (e: Error) => e.message);

  it("NIP: cyfra kontrolna", async () => {
    const v = async (n: string) => (await db.query<{ v: boolean }>(`select nip_valid($1) v`, [n])).rows[0].v;
    expect(await v("5260250274")).toBe(true);
    expect(await v("5260250275")).toBe(false);
    expect(await v("123")).toBe(false);
  });

  it("dane do faktury tylko przed opłaceniem; zły NIP odrzucony", async () => {
    const id = await newOrder();
    expect(await err(db.query(`select set_order_invoice($1,'111-111-11-12','Firma','','','Wrocław')`, [id]))).toContain("NIP_INVALID");
    await db.query(`select set_order_invoice($1,'526-025-02-74','Firma sp. z o.o.','ul. Prosta 1','00-001','Warszawa')`, [id]);
    const o = (await db.query<{ buyer_nip: string; invoice_requested: boolean }>(`select buyer_nip, invoice_requested from orders where id=$1`, [id])).rows[0];
    expect(o).toEqual({ buyer_nip: "5260250274", invoice_requested: true });
    await db.query(`select mark_order_paid($1)`, [id]);
    expect(await err(db.query(`select set_order_invoice($1,'5260250274','X','','','Y')`, [id]))).toContain("ORDER_NOT_PENDING");
  });

  it("faktura dla osoby prywatnej: bez NIP, wymagany adres", async () => {
    const id = await newOrder();
    expect(await err(db.query(`select set_order_invoice($1,'','Jan Kowalski','','','Wrocław')`, [id]))).toContain("INVOICE_DATA_MISSING");
    await db.query(`select set_order_invoice($1,'','Jan Kowalski','ul. Długa 5/2','50-001','Wrocław')`, [id]);
    const o = (await db.query<{ buyer_type: string; buyer_nip: string | null; invoice_requested: boolean }>(`select buyer_type, buyer_nip, invoice_requested from orders where id=$1`, [id])).rows[0];
    expect(o).toEqual({ buyer_type: "person", buyer_nip: null, invoice_requested: true });
    await db.query(`select mark_order_paid($1)`, [id]);
    expect(await claim(id)).toBe("claimed");
    expect((await db.query<{ doc_type: string }>(`select doc_type from orders where id=$1`, [id])).rows[0].doc_type).toBe("fas");
  });

  it("claim: raz 'claimed', potem 'busy'; po wystawieniu 'done'; typ par/fas", async () => {
    const a = await newOrder();
    expect(await claim(a)).toBe("skip"); // nieopłacone
    await db.query(`select mark_order_paid($1)`, [a]);
    expect(await claim(a)).toBe("claimed");
    expect(await claim(a)).toBe("busy");
    expect((await db.query<{ doc_type: string }>(`select doc_type from orders where id=$1`, [a])).rows[0].doc_type).toBe("par");
    await db.query(`update orders set doc_claimed_at = now() - interval '20 minutes' where id=$1`, [a]);
    expect(await claim(a)).toBe("claimed"); // zawieszone – przejęte
    await db.query(`update orders set doc_status='issued' where id=$1`, [a]);
    expect(await claim(a)).toBe("done");

    const b = await newOrder();
    await db.query(`select set_order_invoice($1,'5260250274','Firma','','','Warszawa')`, [b]);
    await db.query(`select mark_order_paid($1)`, [b]);
    expect(await claim(b)).toBe("claimed");
    expect((await db.query<{ doc_type: string; doc_attempts: number }>(`select doc_type, doc_attempts from orders where id=$1`, [b])).rows[0]).toEqual({ doc_type: "fas", doc_attempts: 1 });
  });
});

describe("artykuły do publikacji", () => {
  it("zatwierdzony wymaga terminu; status tylko z listy", async () => {
    await expect(db.query(`insert into article_schedule(slug,status) values ('test-a','approved')`)).rejects.toThrow();
    await expect(db.query(`insert into article_schedule(slug,status,publish_at) values ('test-a','opublikuj',now())`)).rejects.toThrow();
    await db.query(`insert into article_schedule(slug,status,publish_at) values ('test-a','approved',now())`);
    await db.query(`insert into article_schedule(slug,status) values ('test-b','paused')`);
    expect((await db.query(`select count(*)::int n from article_schedule`)).rows[0]).toEqual({ n: 2 });
  });
});

describe("rezerwacje 24 h (obsługa)", () => {
  const R = "piotr-restecki-wroclaw-2027";
  const eid = async (slug: string) => (await db.query<{ id: string }>(`select id from events where slug=$1`, [slug])).rows[0].id;
  const create = (ev: string, seats: number[] | null, qty: number | null) =>
    db.query<{ id: string; total_grosze: number; expires_at: string; reservation: boolean; status: string }>(
      `select * from admin_create_reservation($1, $2::bigint[], $3, 'k@k.pl', 'Klient Testowy', null, 'z maila', null)`, [ev, seats, qty]).then((r) => r.rows[0]);

  it("tylko przy otwartej sprzedaży", async () => {
    await db.query(`update events set sales_open = false where slug=$1`, [R]);
    expect(await err(create(await eid(R), null, 2))).toContain("SALES_CLOSED");
  });

  it("bez numeracji: trzyma N miejsc 24 h, cena z cennika, statystyki i stan 'r'", async () => {
    const id = await eid(R);
    await db.query(`update events set sales_open = true, sales_from = null, sales_end = null where id=$1`, [id]);
    const o = await create(id, null, 3);
    expect(o.reservation).toBe(true);
    expect(o.status).toBe("pending");
    const price = (await db.query<{ p: number }>(`select max(price_grosze) p from price_categories where event_id=$1`, [id])).rows[0].p;
    expect(o.total_grosze).toBe(price * 3);
    const hrs = (new Date(o.expires_at).getTime() - Date.now()) / 3600000;
    expect(hrs).toBeGreaterThan(23.9);
    expect(hrs).toBeLessThan(24.1);
    const held = await db.query<{ n: number }>(`select count(*)::int n from event_seats where order_id=$1 and status='held'`, [o.id]);
    expect(held.rows[0].n).toBe(3);
    const st = (await db.query<{ j: { reserved: number; in_cart: number } }>(`select admin_event_stats($1) j`, [id])).rows[0].j;
    expect(st.reserved).toBeGreaterThanOrEqual(3);
    const map = (await db.query<{ j: unknown[][] }>(`select admin_seat_state($1) j`, [id])).rows[0].j;
    expect(map.filter((s) => s[8] === "r").length).toBeGreaterThanOrEqual(3);
  });

  it("przedłużenie o 24 h; po terminie wygasa i zwalnia miejsca", async () => {
    const id = await eid(R);
    const o = await create(id, null, 1);
    const ext = (await db.query<{ e: string }>(`select admin_extend_reservation($1, 24) e`, [o.id])).rows[0].e;
    expect((new Date(ext).getTime() - Date.now()) / 3600000).toBeGreaterThan(47.9);
    await db.query(`update orders set expires_at = now() - interval '1 minute' where id=$1`, [o.id]);
    await db.query(`select expire_stale_orders()`);
    const r = await db.query<{ status: string }>(`select status from orders where id=$1`, [o.id]);
    expect(r.rows[0].status).toBe("expired");
    const held = await db.query<{ n: number }>(`select count(*)::int n from event_seats where order_id=$1`, [o.id]);
    expect(held.rows[0].n).toBe(0);
    expect(await err(db.query(`select admin_extend_reservation($1, 24)`, [o.id]))).toContain("RESERVATION_CLOSED");
  });

  it("opłacona rezerwacja daje bilety jak zwykłe zamówienie", async () => {
    const o = await create(await eid(R), null, 2);
    expect((await db.query<{ s: string }>(`select mark_order_paid($1) s`, [o.id])).rows[0].s).toBe("paid");
    const t = await db.query<{ n: number }>(`select count(*)::int n from tickets where order_id=$1`, [o.id]);
    expect(t.rows[0].n).toBe(2);
    await db.query(`update events set sales_open = false, sales_from = null, sales_end = '2027-02-21T00:00:00+01:00' where slug=$1`, [R]);
  });

  it("numerowane: zajęte miejsce odrzucone, wolne zarezerwowane", async () => {
    const id = await eid(N);
    await db.query(`update events set sales_open = true, sales_from = null, sales_end = null where id=$1`, [id]);
    const ids = await seatIds(N, 3);
    await hold(N, ids.slice(0, 1));
    expect(await err(create(id, ids, null))).toContain("SEATS_UNAVAILABLE");
    const o = await create(id, ids.slice(1), null);
    const r = await db.query<{ n: number }>(`select count(*)::int n from event_seats where order_id=$1 and status='held'`, [o.id]);
    expect(r.rows[0].n).toBe(2);
    await db.query(`update events set sales_open = false where id=$1`, [id]);
  });
});

describe("edytor kategorii cen", () => {
  const ev = async () => (await db.query<{ id: string }>(`select id from events where slug=$1`, [N])).rows[0].id;
  it("przypisuje wolne miejsca do nowej kategorii; sprzedanych nie rusza", async () => {
    const id = await ev();
    await db.query(`insert into price_categories (event_id, code, name, price_grosze, color, sort) values ($1,'9','Kategoria VIP',49900,'#ffaa00',9)`, [id]);
    const [a, b] = await seatIds(N, 2);
    await db.query(`update event_seats set status='sold', order_id=gen_random_uuid() where event_id=$1 and seat_id=$2`, [id, b]);
    const n = await db.query<{ n: number }>(`select admin_assign_category($1, $2::bigint[], '9') n`, [id, [a, b]]);
    expect(n.rows[0].n).toBe(1);
    const c = await db.query<{ code: string }>(`select pc.code from event_seats es join price_categories pc on pc.id=es.category_id where es.event_id=$1 and es.seat_id=$2`, [id, a]);
    expect(c.rows[0].code).toBe("9");
    expect(await err(db.query(`select admin_assign_category($1, $2::bigint[], 'nie-ma')`, [id, [a]]))).toContain("CATEGORY_NOT_FOUND");
  });
  it("kategorii z miejscami nie da się usunąć; pustą tak", async () => {
    const id = await ev();
    expect(await err(db.query(`select admin_delete_category($1, '9')`, [id]))).toContain("CATEGORY_IN_USE");
    await db.query(`insert into price_categories (event_id, code, name, price_grosze) values ($1,'10','Pusta',100)`, [id]);
    await db.query(`select admin_delete_category($1, '10')`, [id]);
    const r = await db.query(`select 1 from price_categories where event_id=$1 and code='10'`, [id]);
    expect(r.rows).toHaveLength(0);
  });
});

describe("bilety kolekcjonerskie i sklep z płytami", () => {
  it("zestaw: obie płyty w cenie zestawu, nadwyżka w cenie pojedynczej, stan magazynu liczony razem", async () => {
    await db.query(`update products set active = true, price_grosze = 4900, stock = 10`);
    await db.query(`update shop_bundle set active = true, price_grosze = 8899`);
    const o = (await db.query<{ id: string; total_grosze: number; shipping_grosze: number }>(`select id, total_grosze, shipping_grosze from create_shop_order('[{"slug":"mix-flamenco","qty":2},{"slug":"los-duendes-mezalians","qty":1}]'::jsonb, 'a@b.pl', 'Anna Nowak', null, false, 'paczkomat', 'Anna Nowak', '600100200', null, null, null, 'WRO01M')`)).rows[0];
    expect(o.total_grosze).toBe(8899 + 4900 + o.shipping_grosze);
    await db.query(`select mark_shop_order_paid('${o.id}')`);
    const stock = (await db.query<{ stock: number }>(`select stock from products order by sort`)).rows.map((r) => r.stock);
    expect(stock).toEqual([8, 9]);
    const one = (await db.query<{ total_grosze: number; shipping_grosze: number }>(`select total_grosze, shipping_grosze from create_shop_order('[{"slug":"mix-flamenco","qty":1}]'::jsonb, 'a@b.pl', 'Anna Nowak', null, false, 'paczkomat', 'Anna Nowak', '600100200', null, null, null, 'WRO01M')`)).rows[0];
    expect(one.total_grosze).toBe(4900 + one.shipping_grosze);
  });
  it("nazwy płyt są zgodne z okładkami", async () => {
    const r = await db.query<{ title: string }>(`select title from products order by sort`);
    expect(r.rows.map((x) => x.title)).toEqual(["Flamenko Bueno", "Mezalians (Misalliance)"]);
  });
  async function pendingOrder() {
    const ids = await seatIds(W, 2);
    const h = await hold(W, ids);
    const r = await db.query<{ id: string; total_grosze: number }>(`select id, total_grosze from create_order($1, 'k@ex.pl', 'Jan Kolekcjoner')`, [h]);
    return r.rows[0];
  }
  it("wysyłka tylko gdy wydarzenie ma bilety kolekcjonerskie; koszt dostawy z bazy doliczony do sumy", async () => {
    const o = await pendingOrder();
    expect(await err(db.query(`select set_order_delivery($1, 'paczkomat', 'Jan Kolekcjoner', '600100200', null, null, null, 'WRO01M')`, [o.id]))).toContain("COLLECTOR_UNAVAILABLE");
    await db.query(`update events set collector_enabled = true where slug = $1`, [W]);
    expect(await err(db.query(`select set_order_delivery($1, 'paczkomat', 'Jan Kolekcjoner', '600100200', null, null, null, 'zły kod')`, [o.id]))).toContain("SHIPPING_INVALID");
    const r = await db.query<{ total_grosze: number; shipping_grosze: number; ship_locker: string }>(`select total_grosze, shipping_grosze, ship_locker from set_order_delivery($1, 'paczkomat', 'Jan Kolekcjoner', '600 100 200', null, null, null, 'wro01m')`, [o.id]);
    expect(r.rows[0]).toEqual({ total_grosze: o.total_grosze + 1700 + 1000, shipping_grosze: 1700, ship_locker: "WRO01M" });
    const k = await db.query<{ total_grosze: number }>(`select total_grosze from set_order_delivery($1, 'kurier', 'Jan Kolekcjoner', '600100200', 'Prosta 1', '50-001', 'Wrocław')`, [o.id]);
    expect(k.rows[0].total_grosze).toBe(o.total_grosze + 1950 + 1000);
    const back = await db.query<{ total_grosze: number }>(`select total_grosze from set_order_delivery($1, 'email')`, [o.id]);
    expect(back.rows[0].total_grosze).toBe(o.total_grosze);
    await db.query(`update events set collector_enabled = false where slug = $1`, [W]);
  });
  it("obsługa może dać wysyłkę bez włączonej sprzedaży kolekcjonerskiej; przeliczenie zostawia dostawę", async () => {
    const o = await pendingOrder();
    await db.query(`select set_order_delivery($1, 'kurier', 'Jan Kolekcjoner', '600100200', 'Prosta 1', '50-001', 'Wrocław', null, true)`, [o.id]);
    const r = await db.query<{ t: number }>(`select admin_order_recalc($1) t`, [o.id]);
    expect(r.rows[0].t).toBe(o.total_grosze + 1950 + 1000);
  });
  it("zamówienie płyt: cena i dostawa z bazy, magazyn zmniejszany po opłaceniu", async () => {
    await db.query(`update products set stock = 3, price_grosze = 5000, active = true where slug = 'mix-flamenco'`); await db.query(`update products set active = true where slug = 'los-duendes-mezalians'`);
    await db.query(`update shop_bundle set active = false`);
    expect(await err(db.query(`select create_shop_order('[{"slug":"mix-flamenco","qty":4}]'::jsonb, 'a@b.pl', 'Anna Nowak', null, false, 'paczkomat', 'Anna Nowak', '600100200', null, null, null, 'WRO01M')`))).toContain("OUT_OF_STOCK");
    const r = await db.query<{ id: string; total_grosze: number; ref: string }>(`select id, total_grosze, ref from create_shop_order('[{"slug":"mix-flamenco","qty":2},{"slug":"los-duendes-mezalians","qty":1}]'::jsonb, 'a@b.pl', 'Anna Nowak', null, false, 'kurier', 'Anna Nowak', '600100200', 'Prosta 1', '50-001', 'Wrocław', null)`);
    const price = (await db.query<{ p: number }>(`select price_grosze p from products where slug = 'los-duendes-mezalians'`)).rows[0].p;
    expect(r.rows[0].total_grosze).toBe(2 * 5000 + price + 1950);
    expect(r.rows[0].ref).toMatch(/^P[0-9A-F]{7}$/);
    expect((await db.query<{ s: string }>(`select mark_shop_order_paid($1) s`, [r.rows[0].id])).rows[0].s).toBe("paid");
    expect((await db.query<{ s: string }>(`select mark_shop_order_paid($1) s`, [r.rows[0].id])).rows[0].s).toBe("already_paid");
    expect((await db.query<{ stock: number }>(`select stock from products where slug = 'mix-flamenco'`)).rows[0].stock).toBe(1);
    await db.query(`select admin_mark_shipped('shop', $1, 'INP123')`, [r.rows[0].id]);
    expect((await db.query<{ t: string }>(`select tracking_no t from shop_orders where id = $1`, [r.rows[0].id])).rows[0].t).toBe("INP123");
  });
});

describe("ustawienia z panelu", () => {
  it("app_settings ma włączone RLS i jeden wpis na klucz", async () => {
    const r = await db.query<{ on: boolean }>(`select relrowsecurity as on from pg_class where relname = 'app_settings'`);
    expect(r.rows[0].on).toBe(true);
    await db.query(`insert into app_settings (key, value) values ('scanner_pin', 'a')`);
    expect(await err(db.query(`insert into app_settings (key, value) values ('scanner_pin', 'b')`))).toContain("duplicate");
  });
});

describe("podpisy na planie NFM", () => {
  it("„Balkon 2” i „Balkon 3” leżą nad miejscami, nie pod nimi", async () => {
    const r = await db.query<{ level: string; y: number; top: number }>(`
      select l->>'id' as level, (l->'labels'->0->>'y')::int as y,
             (select min(s.y) from seats s where s.venue_id = v.id and s.level = l->>'id' and s.x between 400 and 600)::int as top
        from venues v, jsonb_array_elements(v.layout->'levels') l
       where v.slug = 'nfm-wroclaw' and l->>'id' in ('B2','B3')`);
    expect(r.rows).toHaveLength(2);
    for (const row of r.rows) expect(row.y).toBeLessThan(row.top - 10);
  });
});

describe("bilety kolekcjonerskie: opłata 5 zł i grupy", () => {
  const one = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0];
  const group = async (extra = "") => {
    const ev = await one<{ id: string }>(`select id from events where slug=$1`, [W]);
    const g = await one<{ id: string }>(`insert into allocations (event_id,kind,name,contact_name,contact_email,contact_phone) values ($1,'group','Szkoła','Jan Nowak','j@n.pl','600100200') returning id`, [ev.id]);
    if (extra) await db.query(`update allocations set ${extra} where id=$1`, [g.id]);
    await db.query(`select admin_allocate_seats($1,$2::bigint[])`, [g.id, await seatIds(W, 3)]);
    return g.id;
  };

  it("stawka w bazie zgadza się z tą w aplikacji", async () => {
    expect((await one<{ n: number }>(`select collector_fee_unit() n`)).n).toBe(COLLECTOR_FEE_GROSZE);
  });

  it("zamówienie online: 5 zł za każdy bilet, znika przy e-bilecie", async () => {
    await db.query(`update events set collector_enabled = true where slug = $1`, [W]);
    const o = await one<{ id: string; total_grosze: number }>(`select * from create_order($1,'k@k.pl','K K')`, [await hold(W, await seatIds(W, 2))]);
    const c = await one<{ total_grosze: number; collector_fee_grosze: number }>(`select * from set_order_delivery($1,'paczkomat','Jan Nowak','600100200',null,null,null,'WRO01M')`, [o.id]);
    expect(c).toMatchObject({ collector_fee_grosze: 1000, total_grosze: o.total_grosze + 1000 + 1700 });
    const back = await one<{ total_grosze: number; collector_fee_grosze: number }>(`select * from set_order_delivery($1,'email')`, [o.id]);
    expect(back).toMatchObject({ collector_fee_grosze: 0, total_grosze: o.total_grosze });
    await db.query(`update events set collector_enabled = false where slug = $1`, [W]);
  });

  it("grupa: bez płatności nie ma biletów i miejsca zostają zarezerwowane", async () => {
    const g = await group();
    expect(await err(db.query(`select admin_confirm_group($1)`, [g]))).toContain("PAYMENT_REQUIRED");
    expect((await one<{ n: number }>(`select count(*)::int n from orders where allocation_id=$1`, [g])).n).toBe(0);
    expect((await one<{ n: number }>(`select count(*)::int n from event_seats where allocation_id=$1 and status='blocked'`, [g])).n).toBe(3);
  });

  it("grupa kolekcjonerska trafia do wysyłki bez opłaty, z dostawą; anulowanie biletu nie dolicza opłaty", async () => {
    const g = await group(`delivery='paczkomat', ship_locker='wro01m', paid=true`);
    const id = (await one<{ id: string }>(`select admin_confirm_group($1) id`, [g])).id;
    const o = await one<{ delivery: string; ship_locker: string; ship_name: string; collector_fee_grosze: number; shipping_grosze: number; total_grosze: number }>(`select * from orders where id=$1`, [id]);
    expect(o).toMatchObject({ delivery: "paczkomat", ship_locker: "WRO01M", ship_name: "Jan Nowak", collector_fee_grosze: 0, shipping_grosze: 1700 });
    const items = (await one<{ n: number }>(`select sum(price_grosze)::int n from order_items where order_id=$1`, [id])).n;
    expect(o.total_grosze).toBe(items + 1700);
    const seat = (await one<{ seat_id: number; price_grosze: number }>(`select seat_id, price_grosze from order_items where order_id=$1 limit 1`, [id]));
    await db.query(`select admin_cancel_items($1,$2::bigint[])`, [id, [seat.seat_id]]);
    expect(await one(`select collector_fee_grosze, total_grosze from orders where id=$1`, [id]))
      .toEqual({ collector_fee_grosze: 0, total_grosze: o.total_grosze - seat.price_grosze });
  });

  it("zaproszenia kolekcjonerskie: tylko dostawa, także po zmianie rabatu bez opłaty 5 zł", async () => {
    const g = await group(`delivery='paczkomat', ship_locker='WRO01M', discount_pct=100, paid=true`);
    const id = (await one<{ id: string }>(`select admin_confirm_group($1) id`, [g])).id;
    expect(await one(`select collector_fee_grosze, total_grosze from orders where id=$1`, [id])).toEqual({ collector_fee_grosze: 0, total_grosze: 1700 });
    await db.query(`select admin_group_set_discount($1, 50)`, [g]);
    expect((await one<{ n: number }>(`select collector_fee_grosze n from orders where id=$1`, [id])).n).toBe(0);
  });

  it("odbiór osobisty w grupie: bez opłaty, bez dostawy i bez wymaganego telefonu", async () => {
    const g = await group(`delivery='odbior', contact_phone=null, paid=true`);
    const id = (await one<{ id: string }>(`select admin_confirm_group($1) id`, [g])).id;
    const items = (await one<{ n: number }>(`select sum(price_grosze)::int n from order_items where order_id=$1`, [id])).n;
    expect(await one(`select delivery, shipping_grosze, collector_fee_grosze, total_grosze from orders where id=$1`, [id]))
      .toEqual({ delivery: "odbior", shipping_grosze: 0, collector_fee_grosze: 0, total_grosze: items });
  });

  it("grupa kolekcjonerska bez adresu nie przejdzie", async () => {
    const g = await group(`delivery='paczkomat', paid=true`);
    expect(await err(db.query(`select admin_confirm_group($1)`, [g]))).toContain("SHIPPING_INVALID");
  });
});

describe("numer konta", () => {
  it("przyjmuje tylko numer z poprawną sumą kontrolną", () => {
    // przykładowy numer z dokumentacji IBAN (nie jest kontem organizatora)
    expect(parseAccount("PL61 1090 1014 0000 0712 1981 2874")).toBe("61109010140000071219812874");
    expect(parseAccount("62 1090 1014 0000 0712 1981 2874")).toBeNull();
    expect(parseAccount("1234")).toBeNull();
    expect(formatAccount("61109010140000071219812874")).toBe("61 1090 1014 0000 0712 1981 2874");
  });
});

describe("poprawki artykułów", () => {
  it("przyjmuje tylko poprawkę z tytułem i treścią", async () => {
    await expect(db.query(`insert into article_edits(slug,data) values ('test-a','{"title":"T"}')`)).rejects.toThrow();
    await expect(db.query(`insert into article_edits(slug,data) values ('test-a','{"title":"","body":[]}')`)).rejects.toThrow();
    await db.query(`insert into article_edits(slug,data) values ('test-a','{"title":"T","body":[]}')`);
    expect((await db.query(`select count(*)::int n from article_edits`)).rows[0]).toEqual({ n: 1 });
  });
});
