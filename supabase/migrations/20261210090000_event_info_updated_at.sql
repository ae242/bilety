-- Kiedy ostatnio zmieniły się informacje ważne dla kupujących (start/koniec sprzedaży, ceny, ulgi).
-- Używane do „Zaktualizowano …” w artykułach i dateModified w danych strukturalnych.
alter table events add column if not exists info_updated_at timestamptz;

create or replace function touch_event_info() returns trigger language plpgsql as $$
begin
  if (new.sales_open, new.show_prices, new.sales_from, new.sales_end, new.price_change_at, new.reduced_enabled, new.reduced_info)
     is distinct from
     (old.sales_open, old.show_prices, old.sales_from, old.sales_end, old.price_change_at, old.reduced_enabled, old.reduced_info) then
    new.info_updated_at := now();
  end if;
  return new;
end $$;

drop trigger if exists events_touch_info on events;
create trigger events_touch_info before update on events
  for each row execute function touch_event_info();

create or replace function touch_event_info_from_prices() returns trigger language plpgsql as $$
begin
  if (new.price_grosze, new.reduced_price_grosze, new.next_price_grosze)
     is distinct from (old.price_grosze, old.reduced_price_grosze, old.next_price_grosze) then
    update events set info_updated_at = now() where id = new.event_id;
  end if;
  return new;
end $$;

drop trigger if exists price_categories_touch_info on price_categories;
create trigger price_categories_touch_info after update on price_categories
  for each row execute function touch_event_info_from_prices();
