-- Faktura także dla osoby prywatnej (bez NIP). Taka faktura nie trafia do KSeF (art. 106ga ust. 2 pkt 4 ustawy o VAT).
alter table orders add column buyer_type text check (buyer_type is null or buyer_type in ('company','person'));
alter table orders drop constraint orders_invoice_data;
alter table orders add constraint orders_invoice_data check (
  not invoice_requested or (
    buyer_name is not null and buyer_city is not null and (
      (buyer_type = 'company' and buyer_nip is not null) or
      (buyer_type = 'person' and buyer_nip is null and buyer_street is not null)
    )
  )
);
update orders set buyer_type = 'company' where invoice_requested and buyer_type is null;

/** Dane do faktury – pusty NIP = osoba prywatna (wtedy wymagany adres). Tylko przed opłaceniem. */
create or replace function set_order_invoice(p_order_id uuid, p_nip text, p_name text, p_street text, p_postcode text, p_city text)
returns void language plpgsql as $$
declare v_nip text := regexp_replace(coalesce(p_nip,''), '[^0-9]', '', 'g');
        v_type text := case when v_nip = '' then 'person' else 'company' end;
begin
  if v_type = 'company' and not nip_valid(v_nip) then raise exception 'NIP_INVALID'; end if;
  if coalesce(trim(p_name),'') = '' or coalesce(trim(p_city),'') = ''
     or (v_type = 'person' and coalesce(trim(p_street),'') = '') then raise exception 'INVOICE_DATA_MISSING'; end if;
  update orders set invoice_requested = true, buyer_type = v_type, buyer_nip = nullif(v_nip,''), buyer_name = trim(p_name),
         buyer_street = nullif(trim(p_street),''), buyer_postcode = nullif(trim(p_postcode),''), buyer_city = trim(p_city)
   where id = p_order_id and status = 'pending';
  if not found then raise exception 'ORDER_NOT_PENDING'; end if;
end $$;

do $$
begin
  execute 'revoke execute on function set_order_invoice(uuid,text,text,text,text,text) from public';
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke execute on function set_order_invoice(uuid,text,text,text,text,text) from anon, authenticated'; end if;
end $$;
