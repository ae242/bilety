-- Bilety nienumerowane (wejściówki) i kolejne koncerty poza trasą Jessego Cooka.
--
-- Wejściówka to „miejsce” bez współrzędnych: każda z N sztuk jest wierszem seats/event_seats.
-- Dzięki temu rezerwacje, zamówienia, bilety z QR, skaner, pule bileterii i statystyki działają bez zmian,
-- a klient wybiera tylko liczbę biletów – system sam przydziela wolne sztuki.

alter table events add column series text not null default 'jesse-cook';      -- grupa wydarzeń (strona, teksty)
alter table events add column sales_end timestamptz;                           -- koniec sprzedaży online (null = do koncertu)

-- Czy sala ma bilety nienumerowane.
create or replace function event_is_ga(p_event_id uuid) returns boolean language sql stable as $$
  select coalesce((v.layout->>'generalAdmission')::boolean, false) from events e join venues v on v.id = e.venue_id where e.id = p_event_id
$$;

-- Rezerwacja wejściówek: podajesz liczbę, system bierze wolne sztuki (z pominięciem tych, które blokuje
-- równoległa transakcja). Ponowne wywołanie z tym samym p_hold_id zastępuje poprzednią liczbę.
create or replace function hold_ga(p_event_slug text, p_qty int, p_hold_id uuid default null)
returns table (hold_id uuid, expires_at timestamptz, seat_ids bigint[])
language plpgsql as $$
declare v_event events; v_hold uuid := coalesce(p_hold_id, gen_random_uuid()); v_exp timestamptz; v_ids bigint[];
begin
  select * into v_event from events where slug = p_event_slug;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if not event_is_ga(v_event.id) then raise exception 'INVALID_INPUT'; end if;
  if not v_event.sales_open or (v_event.sales_end is not null and now() >= v_event.sales_end) then raise exception 'SALES_CLOSED'; end if;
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

-- Koniec sprzedaży online obowiązuje też przy rezerwacji miejsc numerowanych.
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
  if not v_event.sales_open or (v_event.sales_end is not null and now() >= v_event.sales_end) then raise exception 'SALES_CLOSED'; end if;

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

-- Panel: wolne wejściówki do przydziału (pula bileterii, grupa, blokada) po liczbie.
create or replace function admin_free_ga(p_event_id uuid, p_qty int) returns bigint[] language plpgsql as $$
declare v_ids bigint[];
begin
  if p_qty is null or p_qty < 1 then raise exception 'NO_SEATS'; end if;
  perform expire_stale_orders();
  select array_agg(x.seat_id) into v_ids from (
    select seat_id from event_seats
     where event_id = p_event_id and (status = 'available' or (status = 'held' and hold_expires_at < now() and order_id is null))
     order by seat_id desc limit p_qty
  ) x;
  if coalesce(array_length(v_ids, 1), 0) < p_qty then raise exception 'SEATS_UNAVAILABLE'; end if;
  return v_ids;
end $$;

-- Panel: n wejściówek z przydziału (z końca puli) – do zwolnienia albo oznaczenia sprzedaży bileterii.
create or replace function admin_alloc_ga(p_allocation_id uuid, p_qty int, p_sold boolean) returns bigint[] language sql stable as $$
  select coalesce(array_agg(seat_id), '{}') from (
    select seat_id from event_seats
     where allocation_id = p_allocation_id and status = 'blocked' and ext_sold = p_sold
     order by seat_id desc limit greatest(p_qty, 0)
  ) x
$$;

-- Klubokawiarnia Mleczarnia – sala bez planu miejsc.
insert into venues (slug, name, hall, street, city, layout)
values ('mleczarnia-wroclaw', 'Klubokawiarnia Mleczarnia', 'Sala koncertowa', 'ul. Pawła Włodkowica 5', 'Wrocław',
        '{"generalAdmission": true, "levels": [], "seatRadius": 0}'::jsonb)
on conflict (slug) do nothing;

-- Piotr „Restek” Restecki – Ritual, 21.02.2027, 18:00. 200 wejściówek, przedsprzedaż 79 zł online do końca 20.02.
-- W dniu koncertu bilety przy wejściu (90 zł) – sprzedaż online kończy się o północy.
insert into events (slug, venue_id, title, description, starts_at, doors_at, sales_open, show_prices, series, sales_end, max_per_order)
select 'piotr-restecki-wroclaw-2027', v.id, 'Piotr „Restek” Restecki – Ritual',
       'Solowy koncert gitarzysty fingerstyle i multiinstrumentalisty w Klubokawiarni Mleczarnia we Wrocławiu.',
       '2027-02-21T18:00:00+01:00', null, false, true, 'restecki', '2027-02-21T00:00:00+01:00', 10
  from venues v where v.slug = 'mleczarnia-wroclaw'
on conflict (slug) do nothing;

insert into price_categories (event_id, code, name, description, price_grosze, color, sort)
select e.id, 'W', 'Bilet wstępu – przedsprzedaż', 'Bilet nienumerowany, wolny wybór miejsca na sali', 7900, '#c08a3e', 0
  from events e where e.slug = 'piotr-restecki-wroclaw-2027'
on conflict (event_id, code) do nothing;

insert into seats (venue_id, level, section, row_label, number, x, y)
select v.id, 'sala', 'Wejściówka', '-', n, 0, 0
  from venues v, generate_series(1, 200) n
 where v.slug = 'mleczarnia-wroclaw'
on conflict (venue_id, section, row_label, number) do nothing;

insert into event_seats (event_id, seat_id, category_id, status)
select e.id, s.id, pc.id, 'available'
  from events e join seats s on s.venue_id = e.venue_id
  join price_categories pc on pc.event_id = e.id and pc.code = 'W'
 where e.slug = 'piotr-restecki-wroclaw-2027'
on conflict (event_id, seat_id) do nothing;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('event_is_ga','hold_ga','hold_seats','admin_free_ga','admin_alloc_ga')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
