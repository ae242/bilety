-- System sprzedaży biletów: schemat i logika rezerwacji.
-- Cała logika, która musi być odporna na równoczesne zakupy, działa w bazie (transakcje + blokady wierszy).
-- Aplikacja łączy się kluczem service_role wyłącznie po stronie serwera; RLS bez polityk blokuje dostęp anonimowy.

create type seat_status   as enum ('available','held','sold','blocked');
create type order_status  as enum ('pending','paid','expired','cancelled','refunded','conflict');
create type ticket_status as enum ('valid','used','void');

create or replace function secure_token() returns text language sql volatile as $$
  select replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')
$$;

create table venues (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null,
  hall        text not null,
  street      text,
  postal_code text,
  city        text not null,
  layout      jsonb not null default '{}'::jsonb      -- poziomy, scena, podpisy do rysowania mapy
);

create table seats (
  id        bigint generated always as identity primary key,
  venue_id  uuid not null references venues on delete cascade,
  level     text not null,
  section   text not null,
  row_label text not null,
  number    int  not null,
  x real not null,
  y real not null,
  unique (venue_id, section, row_label, number)
);

create table events (
  id              uuid primary key default gen_random_uuid(),
  slug            text unique not null,
  venue_id        uuid not null references venues,
  title           text not null,
  description     text,
  starts_at       timestamptz not null,
  doors_at        timestamptz,
  sales_open      boolean not null default false,
  max_per_order   int not null default 10 check (max_per_order between 1 and 50),
  hold_minutes    int not null default 10,
  payment_minutes int not null default 30
);

create table price_categories (
  id           bigint generated always as identity primary key,
  event_id     uuid not null references events on delete cascade,
  code         text not null,
  name         text not null,
  description  text,
  price_grosze int  not null check (price_grosze >= 0),
  color        text not null default '#999999',
  sort         int  not null default 0,
  unique (event_id, code)
);

create table event_seats (
  event_id        uuid   not null references events on delete cascade,
  seat_id         bigint not null references seats,
  category_id     bigint not null references price_categories,
  status          seat_status not null default 'available',
  hold_id         uuid,
  hold_expires_at timestamptz,
  order_id        uuid,
  primary key (event_id, seat_id)
);
create index event_seats_hold_idx  on event_seats (hold_id)  where hold_id  is not null;
create index event_seats_order_idx on event_seats (order_id) where order_id is not null;

create table orders (
  id                  uuid primary key default gen_random_uuid(),
  public_token        text unique not null default secure_token(),
  event_id            uuid not null references events,
  hold_id             uuid not null unique,
  email               text not null,
  full_name           text not null,
  phone               text,
  marketing_consent   boolean not null default false,
  status              order_status not null default 'pending',
  total_grosze        int not null,
  currency            text not null default 'PLN',
  provider            text,
  provider_payment_id text,
  expires_at          timestamptz not null,
  created_at          timestamptz not null default now(),
  paid_at             timestamptz,
  emailed_at          timestamptz
);
create unique index orders_provider_payment_idx on orders (provider, provider_payment_id) where provider_payment_id is not null;
create index orders_status_idx on orders (status, expires_at);

create table order_items (
  order_id      uuid   not null references orders on delete cascade,
  seat_id       bigint not null references seats,
  category_code text not null,
  category_name text not null,
  price_grosze  int  not null,
  primary key (order_id, seat_id)
);

create table tickets (
  id         uuid primary key default gen_random_uuid(),
  code       text unique not null default secure_token(),
  order_id   uuid not null references orders,
  event_id   uuid not null references events,
  seat_id    bigint not null references seats,
  status     ticket_status not null default 'valid',
  used_at    timestamptz,
  used_by    text,
  created_at timestamptz not null default now()
);
create unique index tickets_one_valid_per_seat on tickets (event_id, seat_id) where status <> 'void';

create table payment_events (
  id          bigint generated always as identity primary key,
  provider    text not null,
  external_id text,
  order_id    uuid,
  payload     jsonb,
  received_at timestamptz not null default now()
);

alter table venues           enable row level security;
alter table seats            enable row level security;
alter table events           enable row level security;
alter table price_categories enable row level security;
alter table event_seats      enable row level security;
alter table orders           enable row level security;
alter table order_items      enable row level security;
alter table tickets          enable row level security;
alter table payment_events   enable row level security;

-- Porzucone zamówienia: po czasie na płatność oznacz jako wygasłe i zwolnij miejsca.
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
  return v_n;
end $$;

-- Mapa miejsc wydarzenia ze stanem publicznym: available / taken.
create or replace function event_seat_map(p_event_slug text)
returns table (seat_id bigint, level text, section text, row_label text, number int, x real, y real, category text, state text)
language sql stable as $$
  select s.id, s.level, s.section, s.row_label, s.number, s.x, s.y, pc.code,
         case when es.status = 'available' then 'available'
              when es.status = 'held' and es.hold_expires_at < now() then 'available'
              else 'taken' end
    from events e
    join event_seats es on es.event_id = e.id
    join seats s on s.id = es.seat_id
    join price_categories pc on pc.id = es.category_id
   where e.slug = p_event_slug
$$;

-- Rezerwacja (blokada) miejsc. Wszystko albo nic: jeśli choć jedno miejsce jest zajęte, nic nie zostaje zablokowane.
-- Ponowne wywołanie z tym samym p_hold_id zmienia zestaw miejsc tej samej rezerwacji.
create or replace function hold_seats(p_event_slug text, p_seat_ids bigint[], p_hold_id uuid default null)
returns table (hold_id uuid, expires_at timestamptz)
language plpgsql as $$
declare
  v_event events;
  v_hold  uuid := coalesce(p_hold_id, gen_random_uuid());
  v_exp   timestamptz;
  v_want  int;
  v_got   int;
begin
  select * into v_event from events where slug = p_event_slug;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if not v_event.sales_open then raise exception 'SALES_CLOSED'; end if;

  select count(distinct s) into v_want from unnest(p_seat_ids) s;
  if v_want = 0 or v_want > v_event.max_per_order then raise exception 'BAD_SEAT_COUNT'; end if;

  if exists (select 1 from orders o where o.hold_id = v_hold) then raise exception 'HOLD_LOCKED'; end if;

  perform expire_stale_orders();
  v_exp := now() + make_interval(mins => v_event.hold_minutes);

  update event_seats es set status = 'available', hold_id = null, hold_expires_at = null
   where es.event_id = v_event.id and es.hold_id = v_hold and es.status = 'held'
     and es.order_id is null and not (es.seat_id = any (p_seat_ids));

  update event_seats es
     set status = 'held', hold_id = v_hold, hold_expires_at = v_exp, order_id = null
   where es.event_id = v_event.id
     and es.seat_id = any (p_seat_ids)
     and (es.status = 'available'
          or (es.status = 'held' and (es.hold_expires_at < now() or (es.hold_id = v_hold and es.order_id is null))));
  get diagnostics v_got = row_count;

  if v_got <> v_want then raise exception 'SEATS_UNAVAILABLE'; end if;
  return query select v_hold, v_exp;
end $$;

create or replace function release_hold(p_hold_id uuid) returns int language plpgsql as $$
declare v_n int;
begin
  update event_seats set status = 'available', hold_id = null, hold_expires_at = null
   where hold_id = p_hold_id and status = 'held' and order_id is null;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Zamówienie z aktywnej rezerwacji. Cena liczona w bazie, nigdy z danych przeglądarki.
create or replace function create_order(p_hold_id uuid, p_email text, p_full_name text, p_phone text default null, p_marketing boolean default false)
returns orders language plpgsql as $$
declare
  v_event events;
  v_order orders;
  v_all   int;
  v_ok    int;
  v_total int;
begin
  perform 1 from event_seats where hold_id = p_hold_id for update;
  select count(*), count(*) filter (where status = 'held' and hold_expires_at > now() and order_id is null)
    into v_all, v_ok from event_seats where hold_id = p_hold_id;
  if v_all = 0 or v_all <> v_ok then raise exception 'HOLD_EXPIRED'; end if;
  if exists (select 1 from orders where hold_id = p_hold_id) then raise exception 'HOLD_LOCKED'; end if;

  select e.* into v_event from events e where e.id = (select event_id from event_seats where hold_id = p_hold_id limit 1);
  if not v_event.sales_open then raise exception 'SALES_CLOSED'; end if;

  select sum(pc.price_grosze) into v_total
    from event_seats es join price_categories pc on pc.id = es.category_id
   where es.hold_id = p_hold_id;

  insert into orders (event_id, hold_id, email, full_name, phone, marketing_consent, total_grosze, expires_at)
  values (v_event.id, p_hold_id, lower(trim(p_email)), trim(p_full_name), nullif(trim(coalesce(p_phone,'')),''), p_marketing,
          v_total, now() + make_interval(mins => v_event.payment_minutes))
  returning * into v_order;

  insert into order_items (order_id, seat_id, category_code, category_name, price_grosze)
  select v_order.id, es.seat_id, pc.code, pc.name, pc.price_grosze
    from event_seats es join price_categories pc on pc.id = es.category_id
   where es.hold_id = p_hold_id;

  update event_seats set order_id = v_order.id, hold_expires_at = v_order.expires_at
   where hold_id = p_hold_id;

  return v_order;
end $$;

-- Płatność potwierdzona przez bramkę. Idempotentne: wielokrotny webhook nie tworzy podwójnych biletów.
-- 'conflict' = pieniądze przyszły, ale miejsca zostały już sprzedane komuś innemu (zwrot ręczny).
create or replace function mark_order_paid(p_order_id uuid) returns text language plpgsql as $$
declare
  v_order orders;
  v_held  int;
  v_items int;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_order.status = 'paid' then return 'already_paid'; end if;
  if v_order.status not in ('pending','expired') then return v_order.status::text; end if;

  perform 1 from event_seats where event_id = v_order.event_id and seat_id in (select seat_id from order_items where order_id = v_order.id) for update;
  select count(*) into v_items from order_items where order_id = v_order.id;
  select count(*) into v_held from event_seats es
   where es.event_id = v_order.event_id
     and es.seat_id in (select seat_id from order_items where order_id = v_order.id)
     and (es.order_id = v_order.id and es.status = 'held'
          or (es.status = 'available'));

  if v_held <> v_items then
    update orders set status = 'conflict', paid_at = now() where id = v_order.id;
    return 'conflict';
  end if;

  update event_seats es set status = 'sold', hold_id = null, hold_expires_at = null, order_id = v_order.id
   where es.event_id = v_order.event_id and es.seat_id in (select seat_id from order_items where order_id = v_order.id);
  update orders set status = 'paid', paid_at = now() where id = v_order.id;
  insert into tickets (order_id, event_id, seat_id)
  select v_order.id, v_order.event_id, seat_id from order_items where order_id = v_order.id;
  return 'paid';
end $$;

-- Płatność nieudana / anulowana / wygasła po stronie bramki.
create or replace function mark_order_failed(p_order_id uuid, p_status order_status) returns text language plpgsql as $$
declare v_order orders;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_order.status <> 'pending' then return v_order.status::text; end if;
  update orders set status = p_status where id = v_order.id;
  update event_seats set status = 'available', hold_id = null, hold_expires_at = null, order_id = null
   where order_id = v_order.id and status = 'held';
  return p_status::text;
end $$;

-- Skan przy wejściu. Kod działa jeden raz i tylko na swoje wydarzenie.
create or replace function scan_ticket(p_code text, p_event_slug text, p_scanned_by text)
returns table (result text, section text, row_label text, number int, used_at timestamptz)
language plpgsql as $$
declare
  v_t tickets;
  v_slug text;
  v_s seats;
begin
  select * into v_t from tickets where code = p_code for update;
  if not found then return query select 'invalid', null::text, null::text, null::int, null::timestamptz; return; end if;
  select slug into v_slug from events where id = v_t.event_id;
  select * into v_s from seats where id = v_t.seat_id;
  if v_slug <> p_event_slug then
    return query select 'wrong_event', v_s.section, v_s.row_label, v_s.number, null::timestamptz; return;
  end if;
  if v_t.status = 'void' then
    return query select 'void', v_s.section, v_s.row_label, v_s.number, null::timestamptz; return;
  end if;
  if v_t.status = 'used' then
    return query select 'used', v_s.section, v_s.row_label, v_s.number, v_t.used_at; return;
  end if;
  update tickets set status = 'used', used_at = now(), used_by = p_scanned_by where id = v_t.id;
  return query select 'ok', v_s.section, v_s.row_label, v_s.number, now();
end $$;

-- Cały plan sali jednym wierszem JSON. Supabase domyślnie zwraca maks. 1000 wierszy na zapytanie,
-- a sala NFM ma 1824 miejsca, więc mapa nie może iść jako zwykła lista wierszy.
create or replace function event_seat_state(p_event_slug text) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_array(seat_id, level, section, row_label, number, x, y, category,
                                              case when state = 'available' then 1 else 0 end) order by seat_id), '[]'::jsonb)
    from event_seat_map(p_event_slug)
$$;

-- Funkcje wolno wywołać tylko serwerowi (service_role), nie kluczem publicznym.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in
           ('secure_token','expire_stale_orders','event_seat_map','event_seat_state','hold_seats','release_hold','create_order','mark_order_paid','mark_order_failed','scan_ticket')
  loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop;
end $$;
