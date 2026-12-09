-- Tryb „sprzedaż wkrótce”: sprzedaż zamknięta (sales_open = false) i ukryte ceny (show_prices = false).
-- Ceny zostają w bazie (cennik do zmiany w panelu), ale nie trafiają na stronę ani do danych dla Google.
alter table events add column show_prices boolean not null default true;

update events set sales_open = false, show_prices = false
 where slug in ('jesse-cook-wroclaw-2027', 'jesse-cook-warszawa-2027');

-- Przełączniki z panelu (tylko przez serwer kluczem service_role).
create or replace function admin_set_event_flags(p_event_id uuid, p_sales_open boolean default null, p_show_prices boolean default null)
returns jsonb language plpgsql as $$
declare e events;
begin
  update events set sales_open = coalesce(p_sales_open, sales_open), show_prices = coalesce(p_show_prices, show_prices)
   where id = p_event_id returning * into e;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  return jsonb_build_object('sales_open', e.sales_open, 'show_prices', e.show_prices);
end $$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname = 'admin_set_event_flags'
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
