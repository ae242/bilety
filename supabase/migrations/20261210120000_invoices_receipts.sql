-- Paragony i faktury (Firmino) do zamówień online.
-- Klient może przy zakupie poprosić o fakturę na firmę (NIP); po opłaceniu wystawiamy w Firmino
-- „Paragon VAT” (par) albo „Fakturę sprzedaży” (fas) i dołączamy PDF do maila z biletami.

alter table orders
  add column invoice_requested boolean not null default false,
  add column buyer_nip      text check (buyer_nip is null or buyer_nip ~ '^[0-9]{10}$'),
  add column buyer_name     text check (buyer_name is null or length(buyer_name) between 2 and 300),
  add column buyer_street   text check (buyer_street is null or length(buyer_street) <= 200),
  add column buyer_postcode text check (buyer_postcode is null or length(buyer_postcode) <= 12),
  add column buyer_city     text check (buyer_city is null or length(buyer_city) <= 100),
  add constraint orders_invoice_data check (not invoice_requested or (buyer_nip is not null and buyer_name is not null and buyer_city is not null)),
  -- dokument sprzedaży w Firmino
  add column doc_type       text check (doc_type is null or doc_type in ('par','fas')),
  add column doc_status     text not null default 'none' check (doc_status in ('none','pending','issued','error','skipped')),
  add column doc_firmino_id bigint,
  add column doc_number     text,
  add column doc_error      text,
  add column doc_attempts   int not null default 0,
  add column doc_claimed_at timestamptz,
  add column doc_issued_at  timestamptz,
  add column doc_emailed_at timestamptz;

create index orders_doc_todo_idx on orders (doc_status) where doc_status in ('pending','error');

-- NIP → id kontrahenta w Firmino (oszczędza zapytania – limit API to 500 dziennie)
create table firmino_customers (
  nip        text primary key check (nip ~ '^[0-9]{10}$'),
  firmino_id bigint not null,
  created_at timestamptz not null default now()
);
alter table firmino_customers enable row level security;

/** Poprawność NIP (cyfra kontrolna). */
create or replace function nip_valid(p text) returns boolean language sql immutable as $$
  select p ~ '^[0-9]{10}$' and (
    (substr(p,1,1)::int*6 + substr(p,2,1)::int*5 + substr(p,3,1)::int*7 + substr(p,4,1)::int*2 + substr(p,5,1)::int*3
   + substr(p,6,1)::int*4 + substr(p,7,1)::int*5 + substr(p,8,1)::int*6 + substr(p,9,1)::int*7) % 11
  ) = substr(p,10,1)::int
$$;

/** Dane do faktury – tylko dla zamówienia jeszcze nieopłaconego. */
create or replace function set_order_invoice(p_order_id uuid, p_nip text, p_name text, p_street text, p_postcode text, p_city text)
returns void language plpgsql as $$
declare v_nip text := regexp_replace(coalesce(p_nip,''), '[^0-9]', '', 'g');
begin
  if not nip_valid(v_nip) then raise exception 'NIP_INVALID'; end if;
  if coalesce(trim(p_name),'') = '' or coalesce(trim(p_city),'') = '' then raise exception 'INVOICE_DATA_MISSING'; end if;
  update orders set invoice_requested = true, buyer_nip = v_nip, buyer_name = trim(p_name),
         buyer_street = nullif(trim(p_street),''), buyer_postcode = nullif(trim(p_postcode),''), buyer_city = trim(p_city)
   where id = p_order_id and status = 'pending';
  if not found then raise exception 'ORDER_NOT_PENDING'; end if;
end $$;

/**
 * Rezerwuje wystawienie dokumentu (jedno wywołanie wygrywa, gdy webhook i strona zamówienia przyjdą naraz).
 * Zwraca: 'claimed' – wystaw teraz; 'busy' – ktoś właśnie wystawia; 'done' – już wystawiony; 'skip' – nie dotyczy.
 * Zawieszone 'pending' (np. przerwana funkcja) można przejąć po 15 minutach.
 */
create or replace function claim_order_doc(p_order_id uuid) returns text language plpgsql as $$
declare o orders;
begin
  select * into o from orders where id = p_order_id for update;
  if not found or o.status <> 'paid' then return 'skip'; end if;
  if o.doc_status = 'issued' then return 'done'; end if;
  if o.doc_status = 'skipped' then return 'skip'; end if;
  if coalesce(o.source,'online') <> 'online' or o.total_grosze <= 0 then
    update orders set doc_status = 'skipped' where id = p_order_id;
    return 'skip';
  end if;
  if o.doc_status = 'pending' and o.doc_claimed_at > now() - interval '15 minutes' then return 'busy'; end if;
  update orders set doc_status = 'pending', doc_claimed_at = now(), doc_attempts = doc_attempts + 1,
         doc_type = case when invoice_requested then 'fas' else 'par' end
   where id = p_order_id;
  return 'claimed';
end $$;

do $$
declare f text;
begin
  foreach f in array array['set_order_invoice(uuid,text,text,text,text,text)', 'claim_order_doc(uuid)', 'nip_valid(text)'] loop
    execute format('revoke execute on function %s from public', f);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon, authenticated', f); end if;
  end loop;
end $$;
