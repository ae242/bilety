-- Test A/B wyglądu strony: jasny / Pantone 2027 / ciemny.
-- Anonimowe liczniki dzienne (bez danych osobowych) + wariant zapisany w zamówieniu.

alter table orders add column ab_variant text check (ab_variant in ('light','pantone','dark'));
alter table orders add column theme text check (theme in ('light','pantone','dark'));

create table theme_stats (
  day     date not null,
  variant text not null check (variant in ('light','pantone','dark')),
  metric  text not null check (metric in ('visitor','hold','switch')),
  n       int  not null default 0,
  primary key (day, variant, metric)
);
alter table theme_stats enable row level security;

create or replace function track_theme(p_variant text, p_metric text) returns void language sql as $$
  insert into theme_stats (day, variant, metric, n)
  values ((now() at time zone 'Europe/Warsaw')::date, p_variant, p_metric, 1)
  on conflict (day, variant, metric) do update set n = theme_stats.n + 1
$$;

-- Raport: wg wariantu przypisanego w teście (ab) oraz wg motywu aktywnego w chwili zakupu (theme).
create or replace function admin_theme_report(p_from date default null) returns jsonb language sql stable as $$
  with v(variant) as (values ('light'),('pantone'),('dark')),
  st as (
    select variant,
           coalesce(sum(n) filter (where metric = 'visitor'), 0) visitors,
           coalesce(sum(n) filter (where metric = 'hold'), 0)    holds,
           coalesce(sum(n) filter (where metric = 'switch'), 0)  switches
      from theme_stats where p_from is null or day >= p_from group by variant
  ),
  ab as (
    select o.ab_variant variant, count(distinct o.id) orders, count(oi.*) tickets, coalesce(sum(oi.price_grosze), 0) revenue
      from orders o join order_items oi on oi.order_id = o.id
     where o.status = 'paid' and o.source = 'online' and o.ab_variant is not null
       and (p_from is null or (o.paid_at at time zone 'Europe/Warsaw')::date >= p_from)
     group by 1
  ),
  th as (
    select o.theme variant, count(distinct o.id) orders, coalesce(sum(oi.price_grosze), 0) revenue
      from orders o join order_items oi on oi.order_id = o.id
     where o.status = 'paid' and o.source = 'online' and o.theme is not null
       and (p_from is null or (o.paid_at at time zone 'Europe/Warsaw')::date >= p_from)
     group by 1
  )
  select jsonb_agg(jsonb_build_object(
           'variant', v.variant,
           'visitors', coalesce(st.visitors, 0), 'holds', coalesce(st.holds, 0), 'switches', coalesce(st.switches, 0),
           'orders', coalesce(ab.orders, 0), 'tickets', coalesce(ab.tickets, 0), 'revenue', coalesce(ab.revenue, 0),
           'theme_orders', coalesce(th.orders, 0), 'theme_revenue', coalesce(th.revenue, 0)) order by array_position(array['light','pantone','dark'], v.variant))
    from v left join st using (variant) left join ab using (variant) left join th using (variant)
$$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('track_theme','admin_theme_report')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
