-- Opłata 5 zł za każdy bilet kolekcjonerski; rodzaj biletu i dostawa w rezerwacji grupowej;
-- bilety grupy powstają dopiero po potwierdzeniu płatności.

create or replace function collector_fee_unit() returns int language sql immutable as $$ select 500 $$;

-- Stawka zapisana w zamówieniu: starsze zamówienia (0) nie zmieniają się przy przeliczaniu.
alter table orders add column collector_fee_unit_grosze int not null default 0 check (collector_fee_unit_grosze >= 0);
alter table orders add column collector_fee_grosze int not null default 0 check (collector_fee_grosze >= 0);

-- Suma zamówienia = bilety + dostawa + opłata za bilety kolekcjonerskie.
-- Zaproszenia (grupa z rabatem 100%) są bez opłaty kolekcjonerskiej; dostawa zostaje.
create or replace function admin_order_recalc(p_order_id uuid) returns int language sql as $$
  update orders o set
    collector_fee_grosze = x.fee,
    total_grosze = x.items + o.shipping_grosze + x.fee
  from (
    select s.items, case when c.delivery = 'email' or coalesce(a.discount_pct, 0) >= 100 then 0 else c.collector_fee_unit_grosze * s.n end fee
      from orders c
      left join allocations a on a.id = c.allocation_id
      cross join (select count(*)::int n, coalesce(sum(price_grosze), 0)::int items from order_items where order_id = p_order_id) s
     where c.id = p_order_id
  ) x
  where o.id = p_order_id
  returning o.total_grosze
$$;

create or replace function set_order_delivery(p_order_id uuid, p_method text, p_name text default null, p_phone text default null,
  p_street text default null, p_postcode text default null, p_city text default null, p_locker text default null, p_staff boolean default false)
returns orders language plpgsql as $$
declare v orders; v_ship int := 0; v_locker text := upper(regexp_replace(coalesce(p_locker,''), '\s', '', 'g'));
begin
  select * into v from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v.status <> 'pending' then raise exception 'ORDER_NOT_PENDING'; end if;
  if p_method <> 'email' then
    if not p_staff and not (select collector_enabled from events where id = v.event_id) then raise exception 'COLLECTOR_UNAVAILABLE'; end if;
    select price_grosze into v_ship from shipping_methods where code = p_method and active;
    if v_ship is null then raise exception 'SHIPPING_UNAVAILABLE'; end if;
    if not shipping_valid(p_method, p_name, p_phone, p_street, p_postcode, p_city, v_locker) then raise exception 'SHIPPING_INVALID'; end if;
  end if;
  update orders set delivery = p_method, shipping_grosze = v_ship,
         collector_fee_unit_grosze = case when p_method = 'email' then 0 else collector_fee_unit() end,
         ship_name = case when p_method = 'email' then null else trim(p_name) end,
         ship_phone = case when p_method = 'email' then null else trim(p_phone) end,
         ship_street = case when p_method = 'kurier' then trim(p_street) end,
         ship_postcode = case when p_method = 'kurier' then trim(p_postcode) end,
         ship_city = case when p_method = 'kurier' then trim(p_city) end,
         ship_locker = case when p_method = 'paczkomat' then v_locker end
   where id = p_order_id;
  perform admin_order_recalc(p_order_id);
  select * into v from orders where id = p_order_id;
  return v;
end $$;

-- Rodzaj biletu i adres wysyłki w rezerwacji grupowej (odbiorca i telefon = osoba kontaktowa).
alter table allocations add column delivery text not null default 'email' check (delivery in ('email','paczkomat','kurier'));
alter table allocations add column ship_street text, add column ship_postcode text, add column ship_city text, add column ship_locker text;

create or replace function admin_confirm_group(p_allocation_id uuid) returns uuid language plpgsql as $$
declare a allocations; o orders; v_n int; v_ship int := 0; v_total int; v_locker text;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.kind <> 'group' or a.status <> 'active' then raise exception 'ALLOCATION_LOCKED'; end if;
  if coalesce(trim(a.contact_name), '') = '' or coalesce(trim(a.contact_email), '') = '' then raise exception 'CONTACT_REQUIRED'; end if;
  v_locker := upper(regexp_replace(coalesce(a.ship_locker, ''), '\s', '', 'g'));
  if a.delivery <> 'email' then
    select price_grosze into v_ship from shipping_methods where code = a.delivery and active;
    if v_ship is null then raise exception 'SHIPPING_UNAVAILABLE'; end if;
    if not shipping_valid(a.delivery, a.contact_name, a.contact_phone, a.ship_street, a.ship_postcode, a.ship_city, v_locker) then
      raise exception 'SHIPPING_INVALID';
    end if;
  end if;
  perform 1 from event_seats where allocation_id = a.id for update;
  select count(*) into v_n from event_seats where allocation_id = a.id and status = 'blocked';
  if v_n = 0 then raise exception 'NO_SEATS'; end if;

  insert into orders (event_id, hold_id, email, full_name, phone, status, total_grosze, expires_at, paid_at, provider, source, allocation_id,
                      delivery, shipping_grosze, collector_fee_unit_grosze, ship_name, ship_phone, ship_street, ship_postcode, ship_city, ship_locker)
  values (a.event_id, gen_random_uuid(), lower(trim(a.contact_email)), trim(a.contact_name), nullif(trim(coalesce(a.contact_phone, '')), ''),
          'paid', 0, now(), now(), 'manual', 'group', a.id,
          a.delivery, v_ship, case when a.delivery = 'email' then 0 else collector_fee_unit() end,
          case when a.delivery <> 'email' then trim(a.contact_name) end, case when a.delivery <> 'email' then trim(a.contact_phone) end,
          case when a.delivery = 'kurier' then trim(a.ship_street) end, case when a.delivery = 'kurier' then trim(a.ship_postcode) end,
          case when a.delivery = 'kurier' then trim(a.ship_city) end, case when a.delivery = 'paczkomat' then v_locker end)
  returning * into o;

  insert into order_items (order_id, seat_id, category_code, category_name, price_grosze)
  select o.id, es.seat_id, pc.code, pc.name, round(pc.price_grosze * (100 - a.discount_pct) / 100)::int
    from event_seats es join price_categories pc on pc.id = es.category_id
   where es.allocation_id = a.id and es.status = 'blocked';

  v_total := admin_order_recalc(o.id);
  -- Bilety aktywne dopiero po potwierdzeniu płatności (nie dotyczy zamówień za 0 zł). Wyjątek cofa całą transakcję.
  if v_total > 0 and not a.paid then raise exception 'PAYMENT_REQUIRED'; end if;

  update event_seats set status = 'sold', order_id = o.id where allocation_id = a.id and status = 'blocked';
  insert into tickets (order_id, event_id, seat_id) select o.id, a.event_id, seat_id from order_items where order_id = o.id;
  update allocations set status = 'confirmed', order_id = o.id, updated_at = now() where id = a.id;
  return o.id;
end $$;

do $$
declare f text;
begin
  foreach f in array array['collector_fee_unit()'] loop
    execute format('revoke execute on function %s from public', f);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f); end if;
  end loop;
end $$;
