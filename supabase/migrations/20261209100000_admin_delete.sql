-- Usuwanie pozycji z panelu „dla porządku” – tylko tam, gdzie nie ginie ślad sprzedaży.
-- Przydział: bez zamówienia (grupa nigdy niepotwierdzona) i bez miejsc sprzedanych przez bileterię.
-- Zamówienie: tylko wygasłe (porzucony koszyk), bez biletów.
-- Dziennik zmian (audit_log) zachowuje informację, co i kto usunął.

create or replace function admin_delete_allocation(p_allocation_id uuid) returns int language plpgsql as $$
declare a allocations; v_n int;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.order_id is not null or exists (select 1 from orders where allocation_id = a.id) then raise exception 'ALLOCATION_HAS_ORDER'; end if;
  perform 1 from event_seats where allocation_id = a.id for update;
  if exists (select 1 from event_seats where allocation_id = a.id and ext_sold) then raise exception 'ALLOCATION_HAS_SALES'; end if;
  if exists (select 1 from event_seats where allocation_id = a.id and status <> 'blocked') then raise exception 'ALLOCATION_HAS_ORDER'; end if;
  update event_seats set status = 'available', allocation_id = null, ext_sold = false, ext_sold_at = null
   where allocation_id = a.id;
  get diagnostics v_n = row_count;
  delete from allocations where id = a.id;
  return v_n;
end $$;

create or replace function admin_delete_order(p_order_id uuid) returns text language plpgsql as $$
declare o orders;
begin
  perform expire_stale_orders();
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status <> 'expired' then raise exception 'ORDER_NOT_DELETABLE'; end if;
  if exists (select 1 from tickets where order_id = o.id) then raise exception 'ORDER_NOT_DELETABLE'; end if;
  update event_seats set status = 'available', order_id = null, hold_id = null, hold_expires_at = null
   where order_id = o.id and status = 'held';
  delete from orders where id = o.id;   -- pozycje usuwa kaskada
  return o.ref;
end $$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('admin_delete_allocation','admin_delete_order')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
