-- Edycja pozycji w panelu: zamiana miejsca w zamówieniu, anulowanie pojedynczych biletów,
-- zmiany w potwierdzonej rezerwacji grupowej (dodanie miejsc, zmiana rabatu z przeliczeniem cen).
-- Wszystko w jednej transakcji z blokadą wierszy, jak reszta logiki sprzedaży.

-- Przelicza sumę zamówienia z jego pozycji.
create or replace function admin_order_recalc(p_order_id uuid) returns int language sql as $$
  update orders set total_grosze = (select coalesce(sum(price_grosze), 0) from order_items where order_id = p_order_id)
   where id = p_order_id
  returning total_grosze
$$;

-- Przenosi bilet z jednego miejsca na inne wolne miejsce tego samego koncertu.
-- Stary bilet jest unieważniany, powstaje nowy z nowym kodem QR. Cena zostaje, chyba że p_reprice:
-- wtedy cena z kategorii nowego miejsca (dla grupy z jej rabatem).
create or replace function admin_move_seat(p_order_id uuid, p_from bigint, p_to bigint, p_reprice boolean default false)
returns jsonb language plpgsql as $$
declare o orders; it order_items; es event_seats; pc price_categories; v_disc numeric := 0; v_price int; v_total int;
begin
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status <> 'paid' then raise exception 'ORDER_NOT_EDITABLE'; end if;
  select * into it from order_items where order_id = o.id and seat_id = p_from for update;
  if not found then raise exception 'ITEM_NOT_FOUND'; end if;
  if exists (select 1 from tickets where order_id = o.id and seat_id = p_from and status = 'used') then raise exception 'TICKET_USED'; end if;
  if p_from = p_to then raise exception 'INVALID_INPUT'; end if;

  perform expire_stale_orders();
  select * into es from event_seats where event_id = o.event_id and seat_id = p_to for update;
  if not found then raise exception 'SEATS_UNAVAILABLE'; end if;
  if not (es.status = 'available' or (es.status = 'held' and es.hold_expires_at < now() and es.order_id is null)) then
    raise exception 'SEATS_UNAVAILABLE';
  end if;
  select * into pc from price_categories where id = es.category_id;
  if o.allocation_id is not null then select discount_pct into v_disc from allocations where id = o.allocation_id; end if;
  v_price := case when p_reprice then round(pc.price_grosze * (100 - coalesce(v_disc, 0)) / 100)::int else it.price_grosze end;

  update tickets set status = 'void' where order_id = o.id and seat_id = p_from and status <> 'void';
  update event_seats set status = 'available', order_id = null, hold_id = null, hold_expires_at = null,
                         allocation_id = null, ext_sold = false, ext_sold_at = null
   where event_id = o.event_id and seat_id = p_from;
  update event_seats set status = 'sold', order_id = o.id, hold_id = null, hold_expires_at = null,
                         allocation_id = o.allocation_id, ext_sold = false, ext_sold_at = null
   where event_id = o.event_id and seat_id = p_to;
  update order_items set seat_id = p_to, category_code = pc.code, category_name = pc.name, price_grosze = v_price
   where order_id = o.id and seat_id = p_from;
  insert into tickets (order_id, event_id, seat_id) values (o.id, o.event_id, p_to);
  v_total := admin_order_recalc(o.id);
  return jsonb_build_object('old_price', it.price_grosze, 'new_price', v_price, 'total', v_total);
end $$;

-- Anuluje wybrane bilety z opłaconego zamówienia: bilety unieważnione, miejsca wracają do sprzedaży,
-- suma zamówienia przeliczona. Gdy nic nie zostanie, całe zamówienie dostaje status p_status.
-- Zwrot pieniędzy wykonuje się w panelu operatora płatności (kwota w 'refund').
create or replace function admin_cancel_items(p_order_id uuid, p_seat_ids bigint[], p_status order_status default 'cancelled')
returns jsonb language plpgsql as $$
declare o orders; v_want int; v_got int; v_refund int; v_total int; v_left int;
begin
  if p_status not in ('cancelled','refunded') then raise exception 'INVALID_INPUT'; end if;
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status <> 'paid' then raise exception 'ORDER_NOT_EDITABLE'; end if;
  select count(distinct x) into v_want from unnest(p_seat_ids) x;
  if v_want = 0 then raise exception 'NO_SEATS'; end if;
  perform 1 from order_items where order_id = o.id for update;
  select count(*), coalesce(sum(price_grosze), 0) into v_got, v_refund from order_items where order_id = o.id and seat_id = any (p_seat_ids);
  if v_got <> v_want then raise exception 'ITEM_NOT_FOUND'; end if;
  if exists (select 1 from tickets where order_id = o.id and seat_id = any (p_seat_ids) and status = 'used') then raise exception 'TICKET_USED'; end if;

  update tickets set status = 'void' where order_id = o.id and seat_id = any (p_seat_ids) and status <> 'void';
  update event_seats set status = 'available', order_id = null, hold_id = null, hold_expires_at = null,
                         allocation_id = null, ext_sold = false, ext_sold_at = null
   where event_id = o.event_id and order_id = o.id and seat_id = any (p_seat_ids);
  delete from order_items where order_id = o.id and seat_id = any (p_seat_ids);
  v_total := admin_order_recalc(o.id);
  select count(*) into v_left from order_items where order_id = o.id;
  if v_left = 0 then
    update orders set status = p_status, cancelled_at = now() where id = o.id;
    if o.allocation_id is not null then update allocations set status = 'released', updated_at = now() where id = o.allocation_id; end if;
  elsif o.allocation_id is not null then
    update allocations set updated_at = now() where id = o.allocation_id;
  end if;
  return jsonb_build_object('cancelled', v_got, 'refund', v_refund, 'total', v_total, 'left', v_left,
                            'status', case when v_left = 0 then p_status::text else 'paid' end);
end $$;

-- Dodaje wolne miejsca do potwierdzonej rezerwacji grupowej: od razu bilety z kodami QR, cena z rabatem grupy.
create or replace function admin_group_add_seats(p_allocation_id uuid, p_seat_ids bigint[]) returns int language plpgsql as $$
declare a allocations; o orders; v_want int; v_got int;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.kind <> 'group' or a.status <> 'confirmed' or a.order_id is null then raise exception 'ALLOCATION_LOCKED'; end if;
  select * into o from orders where id = a.order_id for update;
  if o.status <> 'paid' then raise exception 'ORDER_NOT_EDITABLE'; end if;
  select count(distinct x) into v_want from unnest(p_seat_ids) x;
  if v_want = 0 then raise exception 'NO_SEATS'; end if;
  perform expire_stale_orders();
  update event_seats es
     set status = 'sold', order_id = o.id, allocation_id = a.id, hold_id = null, hold_expires_at = null, ext_sold = false, ext_sold_at = null
   where es.event_id = a.event_id and es.seat_id = any (p_seat_ids)
     and (es.status = 'available' or (es.status = 'held' and es.hold_expires_at < now() and es.order_id is null));
  get diagnostics v_got = row_count;
  if v_got <> v_want then raise exception 'SEATS_UNAVAILABLE'; end if;
  insert into order_items (order_id, seat_id, category_code, category_name, price_grosze)
  select o.id, es.seat_id, pc.code, pc.name, round(pc.price_grosze * (100 - a.discount_pct) / 100)::int
    from event_seats es join price_categories pc on pc.id = es.category_id
   where es.event_id = a.event_id and es.seat_id = any (p_seat_ids);
  insert into tickets (order_id, event_id, seat_id) select o.id, a.event_id, x from unnest(p_seat_ids) x group by x;
  perform admin_order_recalc(o.id);
  update allocations set updated_at = now() where id = a.id;
  return v_got;
end $$;

-- Zmienia rabat grupy. Po potwierdzeniu przelicza ceny wszystkich biletów w zamówieniu grupy (kody QR bez zmian).
create or replace function admin_group_set_discount(p_allocation_id uuid, p_pct numeric) returns int language plpgsql as $$
declare a allocations; o orders;
begin
  if p_pct is null or p_pct < 0 or p_pct > 100 then raise exception 'INVALID_INPUT'; end if;
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.kind <> 'group' or a.status = 'released' then raise exception 'ALLOCATION_LOCKED'; end if;
  update allocations set discount_pct = p_pct, updated_at = now() where id = a.id;
  if a.status <> 'confirmed' or a.order_id is null then return null; end if;
  select * into o from orders where id = a.order_id for update;
  if o.status <> 'paid' then raise exception 'ORDER_NOT_EDITABLE'; end if;
  update order_items oi set price_grosze = round(pc.price_grosze * (100 - p_pct) / 100)::int
    from event_seats es join price_categories pc on pc.id = es.category_id
   where oi.order_id = o.id and es.event_id = o.event_id and es.seat_id = oi.seat_id;
  return admin_order_recalc(o.id);
end $$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in
           ('admin_order_recalc','admin_move_seat','admin_cancel_items','admin_group_add_seats','admin_group_set_discount')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
