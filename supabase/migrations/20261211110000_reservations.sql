-- Rezerwacje 24 h zakładane przez obsługę (np. po mailu od klienta).
-- Rezerwacja to zwykłe zamówienie online (source = 'online') ze znacznikiem reservation = true:
-- miejsca są trzymane (held) aż do expires_at, klient płaci przez link /rezerwacja/<public_token>.
-- Po terminie expire_stale_orders() oznacza zamówienie jako wygasłe i zwalnia miejsca, jak przy zwykłym koszyku.

alter table orders add column reservation boolean not null default false;
alter table orders add column reservation_note text;
alter table orders add column reserved_by uuid references admin_users(id) on delete set null;
create index orders_reservation_idx on orders (created_at desc) where reservation;

-- Zakłada rezerwację: numerowane miejsca (p_seat_ids) albo liczba biletów na wydarzeniu bez numeracji (p_qty).
-- Tylko przy otwartej sprzedaży online. Cena liczona w bazie wg aktualnego cennika (bilety normalne).
create or replace function admin_create_reservation(p_event_id uuid, p_seat_ids bigint[], p_qty int, p_email text, p_full_name text,
                                                    p_phone text, p_note text, p_admin uuid, p_hours int default 24)
returns orders language plpgsql as $$
declare
  v_event events;
  v_hold  uuid := gen_random_uuid();
  v_exp   timestamptz := now() + make_interval(hours => greatest(1, least(coalesce(p_hours, 24), 72)));
  v_ids   bigint[];
  v_n     int;
  v_total int;
  v_order orders;
begin
  select * into v_event from events where id = p_event_id;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if not v_event.sales_open or (v_event.sales_from is not null and now() < v_event.sales_from)
     or (v_event.sales_end is not null and now() >= v_event.sales_end) then raise exception 'SALES_CLOSED'; end if;
  if coalesce(trim(p_email), '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(coalesce(trim(p_full_name), '')) < 3 then raise exception 'INVALID_INPUT'; end if;
  perform apply_price_changes();
  perform expire_stale_orders();

  if event_is_ga(v_event.id) then
    if p_qty is null or p_qty < 1 or p_qty > 50 then raise exception 'BAD_SEAT_COUNT'; end if;
    select array_agg(x.seat_id) into v_ids from (
      select es.seat_id from event_seats es
       where es.event_id = v_event.id
         and (es.status = 'available' or (es.status = 'held' and es.hold_expires_at < now() and es.order_id is null))
       order by es.seat_id limit p_qty
       for update skip locked
    ) x;
    if coalesce(array_length(v_ids, 1), 0) < p_qty then raise exception 'SEATS_UNAVAILABLE'; end if;
  else
    select array_agg(distinct s) into v_ids from unnest(coalesce(p_seat_ids, '{}')) s;
    v_n := coalesce(array_length(v_ids, 1), 0);
    if v_n = 0 or v_n > 50 then raise exception 'BAD_SEAT_COUNT'; end if;
    perform 1 from event_seats es where es.event_id = v_event.id and es.seat_id = any (v_ids) for update;
    if (select count(*) from event_seats es
         where es.event_id = v_event.id and es.seat_id = any (v_ids)
           and (es.status = 'available' or (es.status = 'held' and es.hold_expires_at < now() and es.order_id is null))) <> v_n
    then raise exception 'SEATS_UNAVAILABLE'; end if;
  end if;

  update event_seats es set status = 'held', hold_id = v_hold, hold_expires_at = v_exp, order_id = null
   where es.event_id = v_event.id and es.seat_id = any (v_ids);

  select sum(pc.price_grosze) into v_total
    from event_seats es join price_categories pc on pc.id = es.category_id where es.hold_id = v_hold;

  insert into orders (event_id, hold_id, email, full_name, phone, marketing_consent, total_grosze, expires_at, reservation, reservation_note, reserved_by)
  values (v_event.id, v_hold, lower(trim(p_email)), trim(p_full_name), nullif(trim(coalesce(p_phone, '')), ''), false, v_total, v_exp,
          true, nullif(trim(coalesce(p_note, '')), ''), p_admin)
  returning * into v_order;

  insert into order_items (order_id, seat_id, category_code, category_name, price_grosze, ticket_type)
  select v_order.id, es.seat_id, pc.code, pc.name, pc.price_grosze, 'normal'
    from event_seats es join price_categories pc on pc.id = es.category_id
   where es.hold_id = v_hold;

  update event_seats set order_id = v_order.id where hold_id = v_hold;
  return v_order;
end $$;

-- Przedłuża rezerwację (od obecnego terminu, a gdy już minął – od teraz). Działa, dopóki zamówienie czeka na płatność.
create or replace function admin_extend_reservation(p_order_id uuid, p_hours int default 24) returns timestamptz language plpgsql as $$
declare o orders; v_exp timestamptz;
begin
  select * into o from orders where id = p_order_id for update;
  if not found or not o.reservation then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status <> 'pending' then raise exception 'RESERVATION_CLOSED'; end if;
  if (select count(*) from event_seats where order_id = o.id and status = 'held') <> (select count(*) from order_items where order_id = o.id)
  then raise exception 'SEATS_UNAVAILABLE'; end if;
  v_exp := greatest(o.expires_at, now()) + make_interval(hours => greatest(1, least(coalesce(p_hours, 24), 72)));
  update orders set expires_at = v_exp where id = o.id;
  update event_seats set hold_expires_at = v_exp where order_id = o.id and status = 'held';
  return v_exp;
end $$;

-- Stan miejsc na planie sali: 'r' = rezerwacja 24 h czekająca na płatność.
create or replace function admin_seat_state(p_event_id uuid) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_array(
           s.id, s.level, s.section, s.row_label, s.number, s.x, s.y, pc.code,
           case
             when es.status = 'available' or (es.status = 'held' and es.hold_expires_at < now() and es.order_id is null) then 'a'
             when es.status = 'held' and o.reservation then 'r'
             when es.status = 'held' then 'h'
             when es.status = 'sold' and o.source = 'group' then 'g'
             when es.status = 'sold' then 's'
             when a.kind = 'group' then 'go'
             when a.kind = 'partner' and es.ext_sold then 'ps'
             when a.kind = 'partner' then 'p'
             else 'b'
           end,
           es.allocation_id, o.ref) order by s.id), '[]'::jsonb)
    from event_seats es
    join seats s on s.id = es.seat_id
    join price_categories pc on pc.id = es.category_id
    left join allocations a on a.id = es.allocation_id
    left join orders o on o.id = es.order_id and es.status in ('held','sold')
   where es.event_id = p_event_id
$$;

-- Statystyki wydarzenia: nowe pole 'reserved' (rezerwacje 24 h), które nie wlicza się już do 'in_cart'.
create or replace function admin_event_stats(p_event_id uuid) returns jsonb language sql stable as $$
  with s as (
    select es.status, es.ext_sold, es.hold_expires_at, es.order_id, pc.code cat, pc.name cat_name, pc.price_grosze, pc.sort,
           a.kind, o.source, coalesce(o.reservation, false) reservation
      from event_seats es
      join price_categories pc on pc.id = es.category_id
      left join allocations a on a.id = es.allocation_id
      left join orders o on o.id = es.order_id
     where es.event_id = p_event_id
  )
  select jsonb_build_object(
    'capacity',        count(*),
    'available',       count(*) filter (where status = 'available' or (status = 'held' and hold_expires_at < now() and order_id is null)),
    'in_cart',         count(*) filter (where status = 'held' and not reservation and not (hold_expires_at < now() and order_id is null)),
    'reserved',        count(*) filter (where status = 'held' and reservation),
    'sold_online',     count(*) filter (where status = 'sold' and coalesce(source, 'online') = 'online'),
    'group_confirmed', count(*) filter (where status = 'sold' and source = 'group'),
    'group_option',    count(*) filter (where status = 'blocked' and kind = 'group'),
    'partner',         count(*) filter (where status = 'blocked' and kind = 'partner'),
    'partner_sold',    count(*) filter (where status = 'blocked' and kind = 'partner' and ext_sold),
    'blocked',         count(*) filter (where status = 'blocked' and (kind = 'blocked' or kind is null)),
    'revenue_online',  (select coalesce(sum(total_grosze), 0) from orders where event_id = p_event_id and status = 'paid' and source = 'online'),
    'revenue_group',   (select coalesce(sum(total_grosze), 0) from orders where event_id = p_event_id and status = 'paid' and source = 'group'),
    'orders_paid',     (select count(*) from orders where event_id = p_event_id and status = 'paid'),
    'conflicts',       (select count(*) from orders where event_id = p_event_id and status = 'conflict'),
    'partner_revenue', (select coalesce(sum(reported_revenue_grosze), 0) from allocations where event_id = p_event_id and kind = 'partner' and status <> 'released'),
    'by_category', (
      select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'price', price, 'capacity', cap, 'sold', sold, 'available', avail) order by sort, code), '[]'::jsonb)
        from (select cat code, cat_name name, max(price_grosze) price, min(sort) sort, count(*) cap,
                     count(*) filter (where status = 'sold' or (status = 'blocked' and kind = 'partner' and ext_sold)) sold,
                     count(*) filter (where status = 'available' or (status = 'held' and hold_expires_at < now() and order_id is null)) avail
                from s group by cat, cat_name) c
    ),
    'sales_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d, 'tickets', n, 'revenue', r) order by d), '[]'::jsonb)
        from (select (o.paid_at at time zone 'Europe/Warsaw')::date d, count(oi.*) n, sum(oi.price_grosze) r
                from orders o join order_items oi on oi.order_id = o.id
               where o.event_id = p_event_id and o.status = 'paid' and o.paid_at > now() - interval '30 days'
               group by 1) x
    )
  ) from s
$$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('admin_create_reservation', 'admin_extend_reservation', 'admin_seat_state', 'admin_event_stats')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
