-- Plan sprzedaży: narastające cele (bilety, przychód) na kolejne daty i dzienna sprzedaż wg kanału.

alter table events add column sales_start date;                       -- punkt zero planu (0 biletów)
alter table event_seats add column ext_sold_at timestamptz;           -- kiedy bileteria sprzedała miejsce
update event_seats set ext_sold_at = now() where ext_sold and ext_sold_at is null;

create table sales_plan (
  event_id       uuid not null references events on delete cascade,
  target_date    date not null,
  tickets        int not null check (tickets >= 0),            -- narastająco do tej daty
  revenue_grosze bigint not null default 0 check (revenue_grosze >= 0),
  note           text,
  primary key (event_id, target_date)
);
alter table sales_plan enable row level security;

-- Sprzedane przez bileterię: zapamiętaj datę, żeby trafiło do realizacji planu we właściwym dniu.
create or replace function admin_mark_ext_sold(p_allocation_id uuid, p_seat_ids bigint[], p_sold boolean) returns int language plpgsql as $$
declare a allocations; v_n int;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.kind <> 'partner' or a.status <> 'active' then raise exception 'ALLOCATION_LOCKED'; end if;
  update event_seats set ext_sold = p_sold, ext_sold_at = case when p_sold then coalesce(ext_sold_at, now()) end
   where allocation_id = a.id and status = 'blocked' and seat_id = any (p_seat_ids) and ext_sold is distinct from p_sold;
  get diagnostics v_n = row_count;
  update allocations set updated_at = now() where id = a.id;
  return v_n;
end $$;

-- Sprzedaż dzienna wg kanału (online / group / partner), daty w czasie polskim.
-- Bileterie liczone po cenie z cennika (wartość nominalna).
create or replace function admin_sales_daily(p_event_id uuid) returns jsonb language sql stable as $$
  with x as (
    select (o.paid_at at time zone 'Europe/Warsaw')::date d, o.source ch, count(*) t, sum(oi.price_grosze) r
      from orders o join order_items oi on oi.order_id = o.id
     where o.event_id = p_event_id and o.status = 'paid' and o.paid_at is not null
     group by 1, 2
    union all
    select (coalesce(es.ext_sold_at, now()) at time zone 'Europe/Warsaw')::date, 'partner', count(*), sum(pc.price_grosze)
      from event_seats es join price_categories pc on pc.id = es.category_id
     where es.event_id = p_event_id and es.ext_sold and es.status = 'blocked'
     group by 1
  )
  select coalesce(jsonb_agg(jsonb_build_object('day', d, 'ch', ch, 't', t, 'r', r) order by d, ch), '[]'::jsonb) from x
$$;

-- Zapis planu w całości (zastępuje poprzedni). p_rows: [{"date":"2027-01-31","tickets":300,"revenue_grosze":5400000,"note":"..."}]
create or replace function admin_save_plan(p_event_id uuid, p_sales_start date, p_rows jsonb) returns int language plpgsql as $$
declare v_n int;
begin
  if not exists (select 1 from events where id = p_event_id) then raise exception 'EVENT_NOT_FOUND'; end if;
  update events set sales_start = p_sales_start where id = p_event_id;
  delete from sales_plan where event_id = p_event_id;
  insert into sales_plan (event_id, target_date, tickets, revenue_grosze, note)
  select p_event_id, (r->>'date')::date, (r->>'tickets')::int, coalesce((r->>'revenue_grosze')::bigint, 0), nullif(trim(r->>'note'), '')
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('admin_mark_ext_sold','admin_sales_daily','admin_save_plan')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
