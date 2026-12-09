-- Bilety ulgowe i własny tekst „Przed wejściem” na bilecie.
--
-- events.reduced_enabled      – czy w sprzedaży online są bilety ulgowe
-- events.reduced_info         – kto ma prawo do ulgi (pokazywane klientowi i na bilecie)
-- events.entry_note           – tekst „Przed wejściem” na bilecie PDF (null = tekst domyślny)
-- price_categories.reduced_price_grosze – cena ulgowa kategorii (null = brak ulgi w tej kategorii)
-- order_items.ticket_type     – 'normal' | 'reduced'

alter table events add column reduced_enabled boolean not null default false;
alter table events add column reduced_info text;
alter table events add column entry_note text;
alter table price_categories add column reduced_price_grosze int check (reduced_price_grosze is null or reduced_price_grosze >= 0);
alter table order_items add column ticket_type text not null default 'normal' check (ticket_type in ('normal','reduced'));

-- Nowa sygnatura: lista miejsc z rezerwacji kupowanych jako ulgowe. Cena dalej liczona wyłącznie w bazie.
drop function if exists create_order(uuid, text, text, text, boolean);
create or replace function create_order(p_hold_id uuid, p_email text, p_full_name text, p_phone text default null,
                                        p_marketing boolean default false, p_reduced_seat_ids bigint[] default '{}')
returns orders language plpgsql as $$
declare
  v_event events;
  v_order orders;
  v_all   int;
  v_ok    int;
  v_total int;
  v_red   bigint[] := coalesce(p_reduced_seat_ids, '{}');
begin
  perform 1 from event_seats where hold_id = p_hold_id for update;
  select count(*), count(*) filter (where status = 'held' and hold_expires_at > now() and order_id is null)
    into v_all, v_ok from event_seats where hold_id = p_hold_id;
  if v_all = 0 or v_all <> v_ok then raise exception 'HOLD_EXPIRED'; end if;
  if exists (select 1 from orders where hold_id = p_hold_id) then raise exception 'HOLD_LOCKED'; end if;

  select e.* into v_event from events e where e.id = (select event_id from event_seats where hold_id = p_hold_id limit 1);
  if not v_event.sales_open then raise exception 'SALES_CLOSED'; end if;
  perform apply_price_changes();

  if cardinality(v_red) > 0 then
    if not v_event.reduced_enabled then raise exception 'REDUCED_UNAVAILABLE'; end if;
    -- każde miejsce ulgowe musi należeć do tej rezerwacji i mieć cenę ulgową w swojej kategorii
    if exists (select 1 from unnest(v_red) r(seat_id)
                where not exists (select 1 from event_seats es join price_categories pc on pc.id = es.category_id
                                   where es.hold_id = p_hold_id and es.seat_id = r.seat_id and pc.reduced_price_grosze is not null))
    then raise exception 'REDUCED_UNAVAILABLE'; end if;
  end if;

  select sum(case when es.seat_id = any (v_red) then pc.reduced_price_grosze else pc.price_grosze end) into v_total
    from event_seats es join price_categories pc on pc.id = es.category_id
   where es.hold_id = p_hold_id;

  insert into orders (event_id, hold_id, email, full_name, phone, marketing_consent, total_grosze, expires_at)
  values (v_event.id, p_hold_id, lower(trim(p_email)), trim(p_full_name), nullif(trim(coalesce(p_phone,'')),''), p_marketing,
          v_total, now() + make_interval(mins => v_event.payment_minutes))
  returning * into v_order;

  insert into order_items (order_id, seat_id, category_code, category_name, price_grosze, ticket_type)
  select v_order.id, es.seat_id, pc.code, pc.name,
         case when es.seat_id = any (v_red) then pc.reduced_price_grosze else pc.price_grosze end,
         case when es.seat_id = any (v_red) then 'reduced' else 'normal' end
    from event_seats es join price_categories pc on pc.id = es.category_id
   where es.hold_id = p_hold_id;

  update event_seats set order_id = v_order.id, hold_expires_at = v_order.expires_at
   where hold_id = p_hold_id;

  return v_order;
end $$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname = 'create_order'
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
