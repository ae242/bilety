-- Zestaw płyt: po jednej sztuce każdej płyty z listy w jednej cenie. Rabat liczy baza; cenę zmienia się w panelu.
create table shop_bundle (
  id           int primary key default 1 check (id = 1),
  slugs        text[] not null,
  price_grosze int not null check (price_grosze > 0),
  active       boolean not null default true
);
alter table shop_bundle enable row level security;
insert into shop_bundle (slugs, price_grosze) values (array['mix-flamenco','los-duendes-mezalians'], 8900);

-- Ta sama płyta może mieć dwie pozycje: w zestawie i w cenie pojedynczej.
alter table shop_order_items drop constraint shop_order_items_pkey;
alter table shop_order_items add primary key (order_id, product_id, price_grosze);

create or replace function create_shop_order(p_items jsonb, p_email text, p_full_name text, p_phone text, p_marketing boolean,
  p_method text, p_name text, p_ship_phone text, p_street text, p_postcode text, p_city text, p_locker text)
returns shop_orders language plpgsql as $$
declare v shop_orders; v_ship int; v_sum int := 0; it record; v_locker text := upper(regexp_replace(coalesce(p_locker,''), '\s', '', 'g'));
  b shop_bundle; v_cnt int; v_sets int := 0; v_disc int := 0; v_full int; v_off int; v_left int; v_i int := 0;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'CART_EMPTY'; end if;
  select price_grosze into v_ship from shipping_methods where code = p_method and active;
  if v_ship is null then raise exception 'SHIPPING_UNAVAILABLE'; end if;
  if not shipping_valid(p_method, p_name, p_ship_phone, p_street, p_postcode, p_city, v_locker) then raise exception 'SHIPPING_INVALID'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) x where coalesce((x->>'qty')::int, 0) not between 1 and 20) then raise exception 'BAD_QTY'; end if;
  for it in select x->>'slug' as slug, sum((x->>'qty')::int) as qty from jsonb_array_elements(p_items) x group by 1 loop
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

  -- liczba pełnych zestawów w koszyku i rabat na jeden zestaw
  select * into b from shop_bundle where id = 1 and active;
  if found then
    v_cnt := cardinality(b.slugs);
    select case when count(*) = v_cnt then min(q) else 0 end, coalesce(sum(price), 0) into v_sets, v_full
      from (select p.slug, p.price_grosze as price, sum((x->>'qty')::int) as q
              from jsonb_array_elements(p_items) x join products p on p.slug = x->>'slug'
             where p.slug = any (b.slugs) group by p.slug, p.price_grosze) s;
    v_disc := v_full - b.price_grosze;
    if v_disc <= 0 then v_sets := 0; end if;
  end if;

  v_left := v_disc;
  for it in select p.id, p.slug, p.artist || ' – ' || p.title as title, p.price_grosze as price, p.vat_rate, sum((x->>'qty')::int)::int as qty
              from jsonb_array_elements(p_items) x join products p on p.slug = x->>'slug'
             group by p.id, p.slug, p.artist, p.title, p.price_grosze, p.vat_rate, p.sort order by p.sort, p.slug loop
    if v_sets > 0 and it.slug = any (b.slugs) then
      v_i := v_i + 1;
      -- rabat dzielony po równo; ostatnia płyta zestawu bierze resztę z zaokrągleń
      v_off := case when v_i = v_cnt then v_left else v_disc / v_cnt end;
      v_left := v_left - v_off;
      insert into shop_order_items values (v.id, it.id, it.title || ' (zestaw)', v_sets, it.price - v_off, it.vat_rate);
      if it.qty > v_sets then insert into shop_order_items values (v.id, it.id, it.title, it.qty - v_sets, it.price, it.vat_rate); end if;
    else
      insert into shop_order_items values (v.id, it.id, it.title, it.qty, it.price, it.vat_rate);
    end if;
  end loop;
  select coalesce(sum(qty * price_grosze), 0) into v_sum from shop_order_items where order_id = v.id;
  update shop_orders set total_grosze = v_sum + v_ship where id = v.id returning * into v;
  return v;
end $$;

create or replace function mark_shop_order_paid(p_order_id uuid) returns text language plpgsql as $$
declare v shop_orders;
begin
  select * into v from shop_orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v.status = 'paid' then return 'already_paid'; end if;
  update shop_orders set status = 'paid', paid_at = now() where id = p_order_id;
  update products p set stock = greatest(0, p.stock - i.qty)
    from (select product_id, sum(qty)::int qty from shop_order_items where order_id = p_order_id group by product_id) i
   where i.product_id = p.id and p.stock is not null;
  return 'paid';
end $$;
