-- Edytor kategorii cenowych: przypisywanie miejsc do kategorii i usuwanie nieużywanych kategorii.
-- Cena zawsze z cennika w bazie; zmiana kategorii dotyczy tylko miejsc bez zamówienia (sprzedane i opłacone
-- zachowują swoją cenę w order_items).

create or replace function admin_assign_category(p_event_id uuid, p_seat_ids bigint[], p_code text) returns int language plpgsql as $$
declare v_cat bigint; v_n int;
begin
  select id into v_cat from price_categories where event_id = p_event_id and code = p_code;
  if v_cat is null then raise exception 'CATEGORY_NOT_FOUND'; end if;
  if p_seat_ids is null or cardinality(p_seat_ids) = 0 then raise exception 'INVALID_INPUT'; end if;
  update event_seats set category_id = v_cat
   where event_id = p_event_id and seat_id = any (p_seat_ids)
     and order_id is null and status <> 'sold' and category_id <> v_cat;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

create or replace function admin_delete_category(p_event_id uuid, p_code text) returns int language plpgsql as $$
declare v_cat bigint;
begin
  select id into v_cat from price_categories where event_id = p_event_id and code = p_code;
  if v_cat is null then raise exception 'CATEGORY_NOT_FOUND'; end if;
  if exists (select 1 from event_seats where category_id = v_cat) then raise exception 'CATEGORY_IN_USE'; end if;
  delete from price_categories where id = v_cat;
  return 1;
end $$;

do $$ begin
  revoke execute on function admin_assign_category(uuid, bigint[], text) from public;
  revoke execute on function admin_delete_category(uuid, text) from public;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function admin_assign_category(uuid, bigint[], text) from anon, authenticated;
    revoke execute on function admin_delete_category(uuid, text) from anon, authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function admin_assign_category(uuid, bigint[], text) to service_role;
    grant execute on function admin_delete_category(uuid, text) to service_role;
  end if;
end $$;
