-- Panel administracyjny: konta, sesje, dziennik zmian, przydziały miejsc (grupy, pule partnerów, blokady).
-- Miejsca w przydziale mają status 'blocked' i allocation_id, więc znikają ze sprzedaży online.

-- ===== Konta i sesje =====
create type admin_role as enum ('admin','staff');

create table admin_users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null check (email = lower(email)),
  name          text not null,
  password_hash text not null,
  role          admin_role not null default 'staff',
  active        boolean not null default true,
  failed_logins int not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

create table admin_sessions (
  token_hash text primary key,                 -- sha256 tokenu z ciasteczka; sam token nie jest przechowywany
  user_id    uuid not null references admin_users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ip         text,
  user_agent text
);
create index admin_sessions_user_idx on admin_sessions (user_id);

create table audit_log (
  id         bigint generated always as identity primary key,
  user_id    uuid references admin_users on delete set null,
  user_email text,
  action     text not null,
  entity     text,
  entity_id  text,
  details    jsonb,
  at         timestamptz not null default now()
);
create index audit_log_at_idx on audit_log (at desc);

-- ===== Przydziały miejsc =====
create type allocation_kind   as enum ('group','partner','blocked');
create type allocation_status as enum ('active','confirmed','released');

create table allocations (
  id                      uuid primary key default gen_random_uuid(),
  event_id                uuid not null references events on delete cascade,
  kind                    allocation_kind not null,
  name                    text not null,             -- nazwa grupy / bileterii / powód blokady
  organization            text,
  nip                     text,
  contact_name            text,
  contact_email           text,
  contact_phone           text,
  status                  allocation_status not null default 'active',
  option_until            timestamptz,               -- grupa: rezerwacja wstępna ważna do
  discount_pct            numeric(5,2) not null default 0 check (discount_pct between 0 and 100),
  payment_method          text,                      -- przelew / faktura / gotówka / bezpłatne
  paid                    boolean not null default false,
  order_id                uuid references orders,    -- grupa po potwierdzeniu
  reported_revenue_grosze int not null default 0,    -- pula: przychód zgłoszony przez bileterię
  notes                   text,
  created_by              uuid references admin_users on delete set null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index allocations_event_idx on allocations (event_id, kind, status);

alter table event_seats add column allocation_id uuid references allocations;
alter table event_seats add column ext_sold boolean not null default false;   -- pula: sprzedane przez bileterię
create index event_seats_alloc_idx on event_seats (allocation_id) where allocation_id is not null;

alter table orders add column source text not null default 'online' check (source in ('online','group'));
alter table orders add column allocation_id uuid references allocations;
alter table orders add column cancelled_at timestamptz;
alter table orders add column admin_note text;
alter table orders add column ref text generated always as (upper(substr(id::text, 1, 8))) stored;
create index orders_ref_idx on orders (ref);
create index orders_created_idx on orders (event_id, created_at desc);

alter table admin_users    enable row level security;
alter table admin_sessions enable row level security;
alter table audit_log      enable row level security;
alter table allocations    enable row level security;

-- Miejsca zablokowane na starcie (np. Chór) trafiają do przydziału „Blokada”, żeby dało się nimi zarządzać w panelu.
do $$
declare e record; v_id uuid;
begin
  for e in select distinct event_id from event_seats where status = 'blocked' and allocation_id is null loop
    insert into allocations (event_id, kind, name, notes)
    values (e.event_id, 'blocked', 'Zablokowane na starcie', 'Miejsca wyłączone ze sprzedaży w danych początkowych (np. Chór).')
    returning id into v_id;
    update event_seats set allocation_id = v_id where event_id = e.event_id and status = 'blocked' and allocation_id is null;
  end loop;
end $$;

-- Wygasanie: porzucone zamówienia oraz rezerwacje grupowe po terminie opcji.
create or replace function expire_stale_orders() returns int language plpgsql as $$
declare v_n int;
begin
  with x as (
    update orders set status = 'expired'
     where status = 'pending' and expires_at < now()
    returning id
  )
  update event_seats es set status = 'available', hold_id = null, hold_expires_at = null, order_id = null
    from x where es.order_id = x.id and es.status = 'held';
  get diagnostics v_n = row_count;

  with g as (
    update allocations set status = 'released', updated_at = now()
     where kind = 'group' and status = 'active' and option_until is not null and option_until < now()
    returning id
  )
  update event_seats es set status = 'available', allocation_id = null, ext_sold = false
    from g where es.allocation_id = g.id and es.status = 'blocked';
  return v_n;
end $$;

-- Dodaje wolne miejsca do przydziału. Wszystko albo nic.
create or replace function admin_allocate_seats(p_allocation_id uuid, p_seat_ids bigint[]) returns int language plpgsql as $$
declare a allocations; v_want int; v_got int;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.status <> 'active' then raise exception 'ALLOCATION_LOCKED'; end if;
  select count(distinct x) into v_want from unnest(p_seat_ids) x;
  if v_want = 0 then raise exception 'NO_SEATS'; end if;
  perform expire_stale_orders();
  update event_seats es
     set status = 'blocked', allocation_id = a.id, hold_id = null, hold_expires_at = null, ext_sold = false
   where es.event_id = a.event_id and es.seat_id = any (p_seat_ids)
     and (es.status = 'available' or (es.status = 'held' and es.hold_expires_at < now() and es.order_id is null));
  get diagnostics v_got = row_count;
  if v_got <> v_want then raise exception 'SEATS_UNAVAILABLE'; end if;
  update allocations set updated_at = now() where id = a.id;
  return v_got;
end $$;

-- Zwraca miejsca przydziału do sprzedaży online (p_seat_ids = null: wszystkie). Miejsc sprzedanych przez bileterię nie rusza.
-- Gdy w przydziale nic nie zostanie, przydział jest zamykany.
create or replace function admin_release_seats(p_allocation_id uuid, p_seat_ids bigint[] default null) returns int language plpgsql as $$
declare a allocations; v_n int;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.status = 'confirmed' then raise exception 'ALLOCATION_LOCKED'; end if;
  update event_seats set status = 'available', allocation_id = null, ext_sold = false
   where allocation_id = a.id and status = 'blocked' and not ext_sold
     and (p_seat_ids is null or seat_id = any (p_seat_ids));
  get diagnostics v_n = row_count;
  if p_seat_ids is null and not exists (select 1 from event_seats where allocation_id = a.id) then
    update allocations set status = 'released', updated_at = now() where id = a.id;
  else
    update allocations set updated_at = now() where id = a.id;
  end if;
  return v_n;
end $$;

-- Pula bileterii: oznacz / odznacz miejsca jako sprzedane przez partnera.
create or replace function admin_mark_ext_sold(p_allocation_id uuid, p_seat_ids bigint[], p_sold boolean) returns int language plpgsql as $$
declare a allocations; v_n int;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.kind <> 'partner' or a.status <> 'active' then raise exception 'ALLOCATION_LOCKED'; end if;
  update event_seats set ext_sold = p_sold
   where allocation_id = a.id and status = 'blocked' and seat_id = any (p_seat_ids);
  get diagnostics v_n = row_count;
  update allocations set updated_at = now() where id = a.id;
  return v_n;
end $$;

-- Potwierdzenie rezerwacji grupowej: zamówienie (źródło 'group'), ceny z rabatem, bilety z kodami QR.
create or replace function admin_confirm_group(p_allocation_id uuid) returns uuid language plpgsql as $$
declare a allocations; o orders; v_n int;
begin
  select * into a from allocations where id = p_allocation_id for update;
  if not found then raise exception 'ALLOCATION_NOT_FOUND'; end if;
  if a.kind <> 'group' or a.status <> 'active' then raise exception 'ALLOCATION_LOCKED'; end if;
  if coalesce(trim(a.contact_name), '') = '' or coalesce(trim(a.contact_email), '') = '' then raise exception 'CONTACT_REQUIRED'; end if;
  perform 1 from event_seats where allocation_id = a.id for update;
  select count(*) into v_n from event_seats where allocation_id = a.id and status = 'blocked';
  if v_n = 0 then raise exception 'NO_SEATS'; end if;

  insert into orders (event_id, hold_id, email, full_name, phone, status, total_grosze, expires_at, paid_at, provider, source, allocation_id)
  values (a.event_id, gen_random_uuid(), lower(trim(a.contact_email)), trim(a.contact_name), nullif(trim(coalesce(a.contact_phone, '')), ''),
          'paid', 0, now(), now(), 'manual', 'group', a.id)
  returning * into o;

  insert into order_items (order_id, seat_id, category_code, category_name, price_grosze)
  select o.id, es.seat_id, pc.code, pc.name, round(pc.price_grosze * (100 - a.discount_pct) / 100)::int
    from event_seats es join price_categories pc on pc.id = es.category_id
   where es.allocation_id = a.id and es.status = 'blocked';

  update orders set total_grosze = (select coalesce(sum(price_grosze), 0) from order_items where order_id = o.id) where id = o.id;
  update event_seats set status = 'sold', order_id = o.id where allocation_id = a.id and status = 'blocked';
  insert into tickets (order_id, event_id, seat_id) select o.id, a.event_id, seat_id from order_items where order_id = o.id;
  update allocations set status = 'confirmed', order_id = o.id, updated_at = now() where id = a.id;
  return o.id;
end $$;

-- Anulowanie opłaconego zamówienia przez obsługę: bilety unieważnione, miejsca wracają do sprzedaży.
-- Zwrot pieniędzy wykonuje się w panelu operatora płatności; tu tylko status 'refunded'.
create or replace function admin_cancel_order(p_order_id uuid, p_status order_status) returns text language plpgsql as $$
declare o orders;
begin
  if p_status not in ('cancelled','refunded') then raise exception 'INVALID_INPUT'; end if;
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status in ('cancelled','refunded') then
    if o.status = 'cancelled' and p_status = 'refunded' then update orders set status = 'refunded' where id = o.id; return 'refunded'; end if;
    return o.status::text;
  end if;
  if o.status not in ('paid','conflict') then raise exception 'ORDER_NOT_CANCELLABLE'; end if;
  update tickets set status = 'void' where order_id = o.id and status <> 'void';
  update event_seats set status = 'available', order_id = null, hold_id = null, hold_expires_at = null, allocation_id = null, ext_sold = false
   where order_id = o.id;
  update orders set status = p_status, cancelled_at = now() where id = o.id;
  if o.allocation_id is not null then
    update allocations set status = 'released', updated_at = now() where id = o.allocation_id;
  end if;
  return p_status::text;
end $$;

-- Statystyki wydarzenia dla pulpitu (jeden wiersz JSON).
create or replace function admin_event_stats(p_event_id uuid) returns jsonb language sql stable as $$
  with s as (
    select es.status, es.ext_sold, es.hold_expires_at, es.order_id, pc.code cat, pc.name cat_name, pc.price_grosze, pc.sort,
           a.kind, o.source
      from event_seats es
      join price_categories pc on pc.id = es.category_id
      left join allocations a on a.id = es.allocation_id
      left join orders o on o.id = es.order_id
     where es.event_id = p_event_id
  )
  select jsonb_build_object(
    'capacity',        count(*),
    'available',       count(*) filter (where status = 'available' or (status = 'held' and hold_expires_at < now() and order_id is null)),
    'in_cart',         count(*) filter (where status = 'held' and not (hold_expires_at < now() and order_id is null)),
    'sold_online',     count(*) filter (where status = 'sold' and coalesce(source, 'online') = 'online'),
    'group_confirmed', count(*) filter (where status = 'sold' and source = 'group'),
    'group_option',    count(*) filter (where status = 'blocked' and kind = 'group'),
    'partner',         count(*) filter (where status = 'blocked' and kind = 'partner'),
    'partner_sold',    count(*) filter (where status = 'blocked' and kind = 'partner' and ext_sold),
    'blocked',         count(*) filter (where status = 'blocked' and (kind = 'blocked' or kind is null)),
    'revenue_online',  (select coalesce(sum(total_grosze), 0) from orders where event_id = p_event_id and status = 'paid' and source = 'online'),
    'revenue_group',   (select coalesce(sum(total_grosze), 0) from orders where event_id = p_event_id and status = 'paid' and source = 'group'),
    'orders_paid',     (select count(*) from orders where event_id = p_event_id and status = 'paid'),
    'conflicts',       (select count(*) from orders where event_id = p_event_id and status = 'conflict'),
    'partner_revenue', (select coalesce(sum(reported_revenue_grosze), 0) from allocations where event_id = p_event_id and kind = 'partner' and status <> 'released'),
    'by_category', (
      select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'price', price, 'capacity', cap, 'sold', sold, 'available', avail) order by sort, code), '[]'::jsonb)
        from (select cat code, cat_name name, max(price_grosze) price, min(sort) sort, count(*) cap,
                     count(*) filter (where status = 'sold' or (status = 'blocked' and kind = 'partner' and ext_sold)) sold,
                     count(*) filter (where status = 'available' or (status = 'held' and hold_expires_at < now() and order_id is null)) avail
                from s group by cat, cat_name) c
    ),
    'sales_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d, 'tickets', n, 'revenue', r) order by d), '[]'::jsonb)
        from (select (o.paid_at at time zone 'Europe/Warsaw')::date d, count(oi.*) n, sum(oi.price_grosze) r
                from orders o join order_items oi on oi.order_id = o.id
               where o.event_id = p_event_id and o.status = 'paid' and o.paid_at > now() - interval '30 days'
               group by 1) x
    )
  ) from s
$$;

-- Pełny stan miejsc dla planu sali w panelu:
-- [seat_id, level, section, row, number, x, y, kategoria, stan, allocation_id, nr zamówienia]
-- stan: a wolne, h w koszyku, s sprzedane online, g grupa potwierdzona, go grupa wstępna, p pula, ps sprzedane przez bileterię, b blokada
create or replace function admin_seat_state(p_event_id uuid) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_array(
           s.id, s.level, s.section, s.row_label, s.number, s.x, s.y, pc.code,
           case
             when es.status = 'available' or (es.status = 'held' and es.hold_expires_at < now() and es.order_id is null) then 'a'
             when es.status = 'held' then 'h'
             when es.status = 'sold' and o.source = 'group' then 'g'
             when es.status = 'sold' then 's'
             when a.kind = 'group' then 'go'
             when a.kind = 'partner' and es.ext_sold then 'ps'
             when a.kind = 'partner' then 'p'
             else 'b'
           end,
           es.allocation_id, o.ref) order by s.id), '[]'::jsonb)
    from event_seats es
    join seats s on s.id = es.seat_id
    join price_categories pc on pc.id = es.category_id
    left join allocations a on a.id = es.allocation_id
    left join orders o on o.id = es.order_id and es.status in ('held','sold')
   where es.event_id = p_event_id
$$;

-- Przydziały z liczbami miejsc (do list w panelu).
create or replace function admin_allocations(p_kind allocation_kind) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(to_jsonb(a) || jsonb_build_object(
           'event_slug', e.slug, 'event_city', v.city, 'event_starts_at', e.starts_at,
           'seats', (select count(*) from event_seats es where es.allocation_id = a.id),
           'ext_sold', (select count(*) from event_seats es where es.allocation_id = a.id and es.ext_sold),
           'value_grosze', (select coalesce(sum(pc.price_grosze), 0) from event_seats es join price_categories pc on pc.id = es.category_id where es.allocation_id = a.id))
         order by (a.status = 'released'), e.starts_at, a.created_at desc), '[]'::jsonb)
    from allocations a join events e on e.id = a.event_id join venues v on v.id = e.venue_id
   where a.kind = p_kind
$$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in
           ('expire_stale_orders','admin_allocate_seats','admin_release_seats','admin_mark_ext_sold','admin_confirm_group',
            'admin_cancel_order','admin_event_stats','admin_seat_state','admin_allocations')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
