-- Okno sprzedaży z datą i godziną oraz zaplanowana zmiana ceny (np. koniec przedsprzedaży).
--
-- sales_from        – początek sprzedaży online (null = od razu po włączeniu „Sprzedaż otwarta”)
-- sales_end         – koniec sprzedaży online (kolumna istnieje od 20261209130000)
-- price_change_at   – od kiedy obowiązują nowe ceny kategorii (next_price_grosze)
-- Przełącznik sales_open pozostaje głównym wyłącznikiem; daty działają tylko, gdy sprzedaż jest włączona.

alter table events add column sales_from timestamptz;
alter table events add column price_change_at timestamptz;
alter table price_categories add column next_price_grosze int check (next_price_grosze is null or next_price_grosze >= 0);

-- Wprowadza zaplanowane ceny, których termin minął. Cena w price_categories zostaje jedynym źródłem prawdy:
-- zamówienia, strona i statystyki czytają ją jak dotąd. Wywoływana przy rezerwacji i przy odczycie oferty.
create or replace function apply_price_changes() returns int language plpgsql as $$
declare n int;
begin
  update price_categories pc
     set price_grosze = pc.next_price_grosze, next_price_grosze = null
    from events e
   where e.id = pc.event_id and e.price_change_at is not null and e.price_change_at <= now()
     and pc.next_price_grosze is not null;
  get diagnostics n = row_count;
  update events set price_change_at = null
   where price_change_at is not null and price_change_at <= now()
     and not exists (select 1 from price_categories pc where pc.event_id = events.id and pc.next_price_grosze is not null);
  return n;
end $$;

create or replace function hold_ga(p_event_slug text, p_qty int, p_hold_id uuid default null)
returns table (hold_id uuid, expires_at timestamptz, seat_ids bigint[])
language plpgsql as $$
declare v_event events; v_hold uuid := coalesce(p_hold_id, gen_random_uuid()); v_exp timestamptz; v_ids bigint[];
begin
  select * into v_event from events where slug = p_event_slug;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if not event_is_ga(v_event.id) then raise exception 'INVALID_INPUT'; end if;
  if not v_event.sales_open or (v_event.sales_from is not null and now() < v_event.sales_from)
     or (v_event.sales_end is not null and now() >= v_event.sales_end) then raise exception 'SALES_CLOSED'; end if;
  perform apply_price_changes();
  if p_qty is null or p_qty < 1 or p_qty > v_event.max_per_order then raise exception 'BAD_SEAT_COUNT'; end if;
  if exists (select 1 from orders o where o.hold_id = v_hold) then raise exception 'HOLD_LOCKED'; end if;

  perform expire_stale_orders();
  v_exp := now() + make_interval(mins => v_event.hold_minutes);

  update event_seats es set status = 'available', hold_id = null, hold_expires_at = null
   where es.event_id = v_event.id and es.hold_id = v_hold and es.status = 'held' and es.order_id is null;

  select array_agg(x.seat_id) into v_ids from (
    select es.seat_id from event_seats es
     where es.event_id = v_event.id
       and (es.status = 'available' or (es.status = 'held' and es.hold_expires_at < now() and es.order_id is null))
     order by es.seat_id
     limit p_qty
     for update skip locked
  ) x;
  if coalesce(array_length(v_ids, 1), 0) < p_qty then raise exception 'SEATS_UNAVAILABLE'; end if;

  update event_seats es set status = 'held', hold_id = v_hold, hold_expires_at = v_exp, order_id = null
   where es.event_id = v_event.id and es.seat_id = any (v_ids);
  return query select v_hold, v_exp, v_ids;
end $$;

create or replace function hold_seats(p_event_slug text, p_seat_ids bigint[], p_hold_id uuid default null)
returns table (hold_id uuid, expires_at timestamptz)
language plpgsql as $$
declare
  v_event events;
  v_hold  uuid := coalesce(p_hold_id, gen_random_uuid());
  v_exp   timestamptz;
  v_want  int;
  v_got   int;
begin
  select * into v_event from events where slug = p_event_slug;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if not v_event.sales_open or (v_event.sales_from is not null and now() < v_event.sales_from)
     or (v_event.sales_end is not null and now() >= v_event.sales_end) then raise exception 'SALES_CLOSED'; end if;
  perform apply_price_changes();

  select count(distinct s) into v_want from unnest(p_seat_ids) s;
  if v_want = 0 or v_want > v_event.max_per_order then raise exception 'BAD_SEAT_COUNT'; end if;

  if exists (select 1 from orders o where o.hold_id = v_hold) then raise exception 'HOLD_LOCKED'; end if;

  perform expire_stale_orders();
  v_exp := now() + make_interval(mins => v_event.hold_minutes);

  update event_seats es set status = 'available', hold_id = null, hold_expires_at = null
   where es.event_id = v_event.id and es.hold_id = v_hold and es.status = 'held'
     and es.order_id is null and not (es.seat_id = any (p_seat_ids));

  update event_seats es
     set status = 'held', hold_id = v_hold, hold_expires_at = v_exp, order_id = null
   where es.event_id = v_event.id
     and es.seat_id = any (p_seat_ids)
     and (es.status = 'available'
          or (es.status = 'held' and (es.hold_expires_at < now() or (es.hold_id = v_hold and es.order_id is null))));
  get diagnostics v_got = row_count;

  if v_got <> v_want then raise exception 'SEATS_UNAVAILABLE'; end if;
  return query select v_hold, v_exp;
end $$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('apply_price_changes','hold_ga','hold_seats')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
