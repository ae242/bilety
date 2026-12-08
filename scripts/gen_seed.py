"""Generuje supabase/seed.sql z danych sal (data/halls.json)."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
H = json.load(open(root / 'data' / 'halls.json'))
q = lambda s: "'" + str(s).replace("'", "''") + "'"
out = ["-- Dane startowe: sale, miejsca, koncerty Jesse Cooka, kategorie cen.",
       "-- UWAGA: godziny koncertów (19:00) i ceny to wartości robocze do zatwierdzenia.",
       "begin;"]
for v in H['venues']:
    out.append(f"insert into venues (slug,name,hall,street,postal_code,city,layout) values ({q(v['slug'])},{q(v['name'])},{q(v['hall'])},{q(v['street'])},{q(v['postal'])},{q(v['city'])},{q(json.dumps(v['layout'], ensure_ascii=False))}::jsonb);")
out.append("create temp table _seed (venue_slug text, level text, section text, row_label text, number int, x real, y real, cat text) on commit drop;")
rows = []
for v in H['venues']:
    for (lvl, sec, row, num, x, y, cat) in v['seats']:
        rows.append(f"({q(v['slug'])},{q(lvl)},{q(sec)},{q(row)},{num},{x},{y},{q(cat)})")
for i in range(0, len(rows), 500):
    out.append("insert into _seed values\n" + ",\n".join(rows[i:i+500]) + ";")
out.append("""insert into seats (venue_id, level, section, row_label, number, x, y)
select v.id, s.level, s.section, s.row_label, s.number, s.x, s.y from _seed s join venues v on v.slug = s.venue_slug;""")
for e in H['events']:
    out.append(f"""insert into events (slug, venue_id, title, description, starts_at, doors_at, sales_open)
select {q(e['slug'])}, id, {q(e['title'])}, {q(e['description'])}, {q(e['starts_at'])}, {q(e['doors_at'])}, true from venues where slug = {q(e['venue'])};""")
    for i, c in enumerate(e['categories']):
        out.append(f"""insert into price_categories (event_id, code, name, description, price_grosze, color, sort)
select id, {q(c['code'])}, {q(c['name'])}, {q(c['description'])}, {c['price']*100}, {q(c['color'])}, {i} from events where slug = {q(e['slug'])};""")
    blocked = e.get('blocked_sections', [])
    out.append(f"""insert into event_seats (event_id, seat_id, category_id, status)
select e.id, st.id, pc.id, case when st.section = any (array[{','.join(q(b) for b in blocked) or "''"}]::text[]) then 'blocked'::seat_status else 'available'::seat_status end
  from events e
  join venues v on v.id = e.venue_id
  join seats st on st.venue_id = v.id
  join _seed s on s.venue_slug = v.slug and s.section = st.section and s.row_label = st.row_label and s.number = st.number
  join price_categories pc on pc.event_id = e.id and pc.code = s.cat
 where e.slug = {q(e['slug'])};""")
# Świeża instalacja (migracje przed seedem): zablokowane sekcje trafiają do przydziału „Blokada” w panelu.
out.append("""do $$
declare e record; v_id uuid;
begin
  if to_regclass('public.allocations') is null then return; end if;
  for e in select distinct event_id from event_seats where status = 'blocked' and allocation_id is null loop
    insert into allocations (event_id, kind, name, notes)
    values (e.event_id, 'blocked', 'Zablokowane na starcie', 'Miejsca wyłączone ze sprzedaży w danych początkowych (np. Chór).')
    returning id into v_id;
    update event_seats set allocation_id = v_id where event_id = e.event_id and status = 'blocked' and allocation_id is null;
  end loop;
end $$;""")
out.append("commit;")
(root / 'supabase' / 'seed.sql').write_text("\n".join(out) + "\n")
print('seats', len(rows))
