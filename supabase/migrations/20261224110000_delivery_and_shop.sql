-- Wysyłka fizyczna (Paczkomat InPost / kurier): bilety kolekcjonerskie i sklep z płytami.
-- Koszty dostawy są w bazie (shipping_methods); cena zawsze liczona w bazie.

create table shipping_methods (
  code         text primary key check (code in ('paczkomat','kurier')),
  name         text not null,
  price_grosze int  not null check (price_grosze >= 0),
  active       boolean not null default true,
  sort         int not null default 0
);
insert into shipping_methods (code, name, price_grosze, sort) values
  ('paczkomat', 'Paczkomat InPost', 1700, 1),
  ('kurier',    'Kurier (dostawa pod adres)', 1950, 2);
alter table shipping_methods enable row level security;

-- Dane wysyłki wspólne dla zamówień biletów i płyt.
create or replace function shipping_valid(p_method text, p_name text, p_phone text, p_street text, p_postcode text, p_city text, p_locker text)
returns boolean language sql immutable as $$
  select length(trim(coalesce(p_name,''))) >= 3 and length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g')) >= 9 and case p_method
    when 'paczkomat' then coalesce(p_locker,'') ~ '^[A-Z]{3}[0-9]{1,3}[A-Z]{0,3}$'
    when 'kurier' then length(trim(coalesce(p_street,''))) >= 3 and coalesce(p_postcode,'') ~ '^\d{2}-\d{3}$' and length(trim(coalesce(p_city,''))) >= 2
    else false end
$$;

-- ── Bilety kolekcjonerskie ───────────────────────────────────────────────
alter table events add column collector_enabled boolean not null default false;   -- czy w sprzedaży online jest bilet kolekcjonerski

alter table orders add column delivery text not null default 'email' check (delivery in ('email','paczkomat','kurier'));
alter table orders add column shipping_grosze int not null default 0 check (shipping_grosze >= 0);
alter table orders add column ship_name text, add column ship_phone text, add column ship_street text,
                   add column ship_postcode text, add column ship_city text, add column ship_locker text;
alter table orders add column printed_at timestamptz, add column shipped_at timestamptz, add column tracking_no text;
create index orders_to_ship_idx on orders (paid_at) where delivery <> 'email' and shipped_at is null;

-- Suma zamówienia = bilety + dostawa.
create or replace function admin_order_recalc(p_order_id uuid) returns int language sql as $$
  update orders set total_grosze = (select coalesce(sum(price_grosze), 0) from order_items where order_id = p_order_id) + shipping_grosze
   where id = p_order_id
  returning total_grosze
$$;

-- Zamiana nieopłaconego zamówienia biletów na bilet kolekcjonerski z wysyłką (albo z powrotem na e-bilet).
-- p_staff = true: obsługa (rezerwacja w panelu) – nie wymaga włączonej sprzedaży kolekcjonerskiej.
create or replace function set_order_delivery(p_order_id uuid, p_method text, p_name text default null, p_phone text default null,
  p_street text default null, p_postcode text default null, p_city text default null, p_locker text default null, p_staff boolean default false)
returns orders language plpgsql as $$
declare v orders; v_ship int := 0; v_locker text := upper(regexp_replace(coalesce(p_locker,''), '\s', '', 'g'));
begin
  select * into v from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v.status <> 'pending' then raise exception 'ORDER_NOT_PENDING'; end if;
  if p_method <> 'email' then
    if not p_staff and not (select collector_enabled from events where id = v.event_id) then raise exception 'COLLECTOR_UNAVAILABLE'; end if;
    select price_grosze into v_ship from shipping_methods where code = p_method and active;
    if v_ship is null then raise exception 'SHIPPING_UNAVAILABLE'; end if;
    if not shipping_valid(p_method, p_name, p_phone, p_street, p_postcode, p_city, v_locker) then raise exception 'SHIPPING_INVALID'; end if;
  end if;
  update orders set delivery = p_method, shipping_grosze = v_ship,
         ship_name = case when p_method = 'email' then null else trim(p_name) end,
         ship_phone = case when p_method = 'email' then null else trim(p_phone) end,
         ship_street = case when p_method = 'kurier' then trim(p_street) end,
         ship_postcode = case when p_method = 'kurier' then trim(p_postcode) end,
         ship_city = case when p_method = 'kurier' then trim(p_city) end,
         ship_locker = case when p_method = 'paczkomat' then v_locker end,
         total_grosze = (select coalesce(sum(price_grosze), 0) from order_items where order_id = p_order_id) + v_ship
   where id = p_order_id returning * into v;
  return v;
end $$;

-- ── Sklep: płyty ─────────────────────────────────────────────────────────
create table products (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  artist       text not null,
  description  text,
  price_grosze int  not null check (price_grosze >= 0),
  vat_rate     int  not null default 23 check (vat_rate in (0,5,8,23)),
  stock        int  check (stock is null or stock >= 0),          -- null = bez limitu
  active       boolean not null default true,
  sort         int not null default 0,
  created_at   timestamptz not null default now()
);
alter table products enable row level security;

create table shop_orders (
  id                  uuid primary key default gen_random_uuid(),
  ref                 text generated always as ('P' || upper(substr(id::text, 1, 7))) stored,
  public_token        text unique not null default secure_token(),
  status              order_status not null default 'pending',
  email               text not null,
  full_name           text not null,
  phone               text,
  marketing_consent   boolean not null default false,
  delivery            text not null check (delivery in ('paczkomat','kurier')),
  ship_name text not null, ship_phone text not null, ship_street text, ship_postcode text, ship_city text, ship_locker text,
  shipping_grosze     int not null check (shipping_grosze >= 0),
  total_grosze        int not null check (total_grosze >= 0),
  provider            text,
  provider_payment_id text,
  expires_at          timestamptz not null,
  created_at          timestamptz not null default now(),
  paid_at             timestamptz,
  emailed_at          timestamptz,
  shipped_at          timestamptz,
  tracking_no         text,
  admin_note          text,
  doc_status text, doc_type text, doc_number text, doc_firmino_id bigint, doc_error text, doc_issued_at timestamptz
);
create unique index shop_orders_payment_idx on shop_orders (provider, provider_payment_id) where provider_payment_id is not null;
alter table shop_orders enable row level security;

create table shop_order_items (
  order_id     uuid not null references shop_orders on delete cascade,
  product_id   uuid not null references products,
  title        text not null,
  qty          int  not null check (qty between 1 and 20),
  price_grosze int  not null,
  vat_rate     int  not null,
  primary key (order_id, product_id)
);
alter table shop_order_items enable row level security;

-- Zamówienie płyt: ceny i koszt dostawy z bazy. p_items = [{"slug":"…","qty":1}, …].
create or replace function create_shop_order(p_items jsonb, p_email text, p_full_name text, p_phone text, p_marketing boolean,
  p_method text, p_name text, p_ship_phone text, p_street text, p_postcode text, p_city text, p_locker text)
returns shop_orders language plpgsql as $$
declare v shop_orders; v_ship int; v_sum int := 0; it record; v_locker text := upper(regexp_replace(coalesce(p_locker,''), '\s', '', 'g'));
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'CART_EMPTY'; end if;
  select price_grosze into v_ship from shipping_methods where code = p_method and active;
  if v_ship is null then raise exception 'SHIPPING_UNAVAILABLE'; end if;
  if not shipping_valid(p_method, p_name, p_ship_phone, p_street, p_postcode, p_city, v_locker) then raise exception 'SHIPPING_INVALID'; end if;
  for it in select x->>'slug' as slug, (x->>'qty')::int as qty from jsonb_array_elements(p_items) x loop
    if it.qty is null or it.qty < 1 or it.qty > 20 then raise exception 'BAD_QTY'; end if;
    if not exists (select 1 from products where slug = it.slug and active) then raise exception 'PRODUCT_UNAVAILABLE'; end if;
    if exists (select 1 from products where slug = it.slug and stock is not null and stock < it.qty) then raise exception 'OUT_OF_STOCK'; end if;
  end loop;
  insert into shop_orders (email, full_name, phone, marketing_consent, delivery, ship_name, ship_phone, ship_street, ship_postcode, ship_city, ship_locker,
                           shipping_grosze, total_grosze, expires_at)
  values (lower(trim(p_email)), trim(p_full_name), nullif(trim(coalesce(p_phone,'')),''), coalesce(p_marketing,false), p_method, trim(p_name), trim(p_ship_phone),
          case when p_method = 'kurier' then trim(p_street) end, case when p_method = 'kurier' then trim(p_postcode) end,
          case when p_method = 'kurier' then trim(p_city) end, case when p_method = 'paczkomat' then v_locker end,
          v_ship, 0, now() + interval '60 minutes')
  returning * into v;
  insert into shop_order_items (order_id, product_id, title, qty, price_grosze, vat_rate)
  select v.id, p.id, p.artist || ' – ' || p.title, sum(x.qty), p.price_grosze, p.vat_rate
    from (select x->>'slug' slug, (x->>'qty')::int qty from jsonb_array_elements(p_items) x) x join products p on p.slug = x.slug
   group by p.id, p.artist, p.title, p.price_grosze, p.vat_rate;
  select coalesce(sum(qty * price_grosze), 0) into v_sum from shop_order_items where order_id = v.id;
  update shop_orders set total_grosze = v_sum + v_ship where id = v.id returning * into v;
  return v;
end $$;

-- Płatność przyjęta: zamówienie opłacone, stan magazynu zmniejszony. Bezpieczne do wielokrotnego wywołania.
create or replace function mark_shop_order_paid(p_order_id uuid) returns text language plpgsql as $$
declare v shop_orders;
begin
  select * into v from shop_orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v.status = 'paid' then return 'already_paid'; end if;
  update shop_orders set status = 'paid', paid_at = now() where id = p_order_id;
  update products p set stock = greatest(0, p.stock - i.qty) from shop_order_items i where i.order_id = p_order_id and i.product_id = p.id and p.stock is not null;
  return 'paid';
end $$;

create or replace function mark_shop_order_failed(p_order_id uuid, p_status order_status) returns text language plpgsql as $$
begin
  update shop_orders set status = p_status where id = p_order_id and status = 'pending';
  return (select status::text from shop_orders where id = p_order_id);
end $$;

-- Obsługa: oznaczenie wysyłki (bilety kolekcjonerskie i płyty).
create or replace function admin_mark_shipped(p_kind text, p_order_id uuid, p_tracking text, p_shipped boolean default true) returns timestamptz language plpgsql as $$
declare v_at timestamptz := case when p_shipped then now() end;
begin
  if p_kind = 'tickets' then
    update orders set shipped_at = v_at, tracking_no = case when p_shipped then nullif(trim(coalesce(p_tracking,'')),'') end
     where id = p_order_id and status = 'paid' and delivery <> 'email';
  elsif p_kind = 'shop' then
    update shop_orders set shipped_at = v_at, tracking_no = case when p_shipped then nullif(trim(coalesce(p_tracking,'')),'') end
     where id = p_order_id and status = 'paid';
  else raise exception 'INVALID_INPUT';
  end if;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  return v_at;
end $$;

-- Płyty: ceny robocze, sprzedaż wyłączona do czasu ustawienia cen w panelu.
insert into products (slug, title, artist, description, price_grosze, vat_rate, sort, active) values
  ('mix-flamenco', 'Mix Flamenco', 'Fandango Polska', 'Składanka flamenco Fandango Polska: Paco de Lucía, Tomatito i Michel Camilo, José Mercé, Rafael Cortés, Carlos Piñana, Manuel Montero, Danza del Fuego i Ultra High Flamenco.', 4900, 23, 1, false),
  ('los-duendes-mezalians', 'Mezalians', 'Los Duendes', 'Album wrocławskiego zespołu Los Duendes (2023). Płyta dotarła do 7. miejsca folkowej listy Dobrzyńskiego, a utwór „Fantasía” – do 1. miejsca listy Radia Wnet.', 4900, 23, 2, false);

do $$
declare f text;
begin
  foreach f in array array['shipping_valid(text,text,text,text,text,text,text)', 'set_order_delivery(uuid,text,text,text,text,text,text,text,boolean)',
    'create_shop_order(jsonb,text,text,text,boolean,text,text,text,text,text,text,text)', 'mark_shop_order_paid(uuid)', 'mark_shop_order_failed(uuid,order_status)',
    'admin_mark_shipped(text,uuid,text,boolean)', 'admin_order_recalc(uuid)'] loop
    execute format('revoke execute on function %s from public', f);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function %s to service_role', f); end if;
  end loop;
end $$;
