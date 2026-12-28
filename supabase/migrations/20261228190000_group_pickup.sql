-- Grupy: bilety kolekcjonerskie z odbiorem osobistym (delivery = 'odbior', bez kosztu dostawy, z opłatą 5 zł).

alter table orders drop constraint orders_delivery_check;
alter table orders add constraint orders_delivery_check check (delivery in ('email','paczkomat','kurier','odbior'));
alter table allocations drop constraint allocations_delivery_check;
alter table allocations add constraint allocations_delivery_check check (delivery in ('email','paczkomat','kurier','odbior'));

create or replace function admin_confirm_group(p_allocation_id uuid) returns uuid language plpgsql as $$
declare a allocations; o orders; v_n int; v_ship int := 0; v_total int; v_locker text;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.kind <> 'group' or a.status <> 'active' then raise exception 'ALLOCATION_LOCKED'; end if;
  if coalesce(trim(a.contact_name), '') = '' or coalesce(trim(a.contact_email), '') = '' then raise exception 'CONTACT_REQUIRED'; end if;
  v_locker := upper(regexp_replace(coalesce(a.ship_locker, ''), '\s', '', 'g'));
  if a.delivery in ('paczkomat', 'kurier') then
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
