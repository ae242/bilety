-- Usuwanie z panelu także anulowanych zamówień (np. testowych).
-- Warunki: status 'expired' (bez biletów) albo 'cancelled' – wszystkie bilety unieważnione i nigdy nie zeskanowane.
-- Zwrócone ('refunded') i opłacone nie są usuwane. Dziennik zmian (audit_log) zachowuje informację, co i kto usunął.
create or replace function admin_delete_order(p_order_id uuid) returns text language plpgsql as $$
declare o orders;
begin
  perform expire_stale_orders();
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status = 'expired' then
    if exists (select 1 from tickets where order_id = o.id) then raise exception 'ORDER_NOT_DELETABLE'; end if;
  elsif o.status = 'cancelled' then
    if exists (select 1 from tickets where order_id = o.id and (status <> 'void' or used_at is not null)) then raise exception 'ORDER_NOT_DELETABLE'; end if;
    if exists (select 1 from event_seats where order_id = o.id and status <> 'held') then raise exception 'ORDER_NOT_DELETABLE'; end if;
  else
    raise exception 'ORDER_NOT_DELETABLE';
  end if;
  update event_seats set status = 'available', order_id = null, hold_id = null, hold_expires_at = null
   where order_id = o.id and status = 'held';
  update allocations set order_id = null, updated_at = now() where order_id = o.id;
  delete from tickets where order_id = o.id;
  delete from orders where id = o.id;   -- pozycje usuwa kaskada
  return o.ref;
end $$;

revoke execute on function admin_delete_order(uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke execute on function admin_delete_order(uuid) from anon, authenticated; end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function admin_delete_order(uuid) to service_role; end if;
end $$;
