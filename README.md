# System sprzedaży biletów – Jesse Cook 2027

Sprzedaż biletów online z wyborem miejsca na planie sali dla dwóch koncertów:

- **Wrocław**, Narodowe Forum Muzyki, Sala Główna – 1824 miejsca
- **Warszawa**, Filharmonia Narodowa, Sala Koncertowa – 1076 miejsc

Stack: Next.js 15 (Vercel), Supabase (Postgres), płatności Mollie lub Stripe, e-maile Resend.

## Co działa

- Strony koncertów z planem sali, kategoriami cen i danymi schema.org (MusicEvent).
- Wybór do 10 miejsc, blokada miejsc na 10 minut, potem do 30 minut na płatność.
- Rezerwacje są „wszystko albo nic” i odporne na równoczesne zakupy (blokady wierszy w Postgresie).
- Płatność na stronie Mollie (BLIK, Przelewy24, karty, Apple Pay, Google Pay) albo Stripe Checkout.
- Webhooki idempotentne: ponowione powiadomienie nie tworzy podwójnych biletów.
- Płatność, która dotrze po czasie za miejsca sprzedane już komuś innemu, oznacza zamówienie jako `conflict` (do zwrotu ręcznego).
- Bilety PDF (strona A4 na miejsce, kod QR), e-mail z załącznikiem, pobieranie ze strony zamówienia.
- Skaner wejść `/skaner` na telefonie: PIN obsługi, aparat lub ręczny kod, kod działa raz i tylko na swój koncert.
- Chór NFM jest na starcie zablokowany (sprzedaż po ok. 70% reszty sali).

## Uruchomienie krok po kroku

### 1. Supabase
1. Załóż projekt w regionie Frankfurt (eu-central-1).
2. SQL Editor → wklej i uruchom `supabase/migrations/20261208000000_init.sql`.
3. Potem `supabase/seed.sql` (sale, miejsca, koncerty, ceny). Jeśli edytor odrzuci tak duży plik, użyj `psql` z connection stringiem z Project Settings → Database.
4. Skopiuj `Project URL` i klucz `service_role` (Project Settings → API).

### 2. Płatności
**Mollie (domyślnie):** załóż konto, przejdź weryfikację firmy, włącz metody BLIK, Przelewy24, karty, Apple Pay, Google Pay. Do testów użyj klucza `test_…`. Webhook ustawia się automatycznie przy każdej płatności (wymaga adresu https).

**Stripe:** ustaw `PAYMENT_PROVIDER=stripe`, włącz BLIK, Przelewy24, karty i portfele w panelu. Dodaj webhook na `https://twoja-domena.pl/api/webhooks/stripe` ze zdarzeniami `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` i wpisz jego sekret do `STRIPE_WEBHOOK_SECRET`.

### 3. E-mail
Resend: dodaj i zweryfikuj domenę (rekordy DNS), wpisz klucz i adres nadawcy.

### 4. Vercel
1. Importuj repozytorium.
2. Wpisz zmienne z `.env.example` (Settings → Environment Variables).
3. Podłącz domenę, ustaw `NEXT_PUBLIC_SITE_URL` na `https://twoja-domena.pl`.

### 5. Przed startem sprzedaży
- [ ] Godziny koncertów i otwarcia drzwi (w seedzie są robocze 19:00 / 18:00): `update events set starts_at = '2027-11-28 20:00+01', doors_at = … where slug = …;`
- [ ] Ceny (robocze: 239 / 199 / 159 / 119 zł): `update price_categories set price_grosze = 24900 where …;`
- [ ] Regulamin i polityka prywatności – szablony w `src/app/regulamin` i `src/app/polityka-prywatnosci`, do uzupełnienia i weryfikacji przez prawnika.
- [ ] Dane organizatora w zmiennych środowiskowych.
- [ ] Testowy zakup w trybie testowym bramki, sprawdzenie e-maila i PDF, skan biletu na `/skaner`.
- [ ] Przełączenie bramki na klucz produkcyjny.

## Codzienna obsługa (SQL Editor)

```sql
-- otwarcie / zamknięcie sprzedaży
update events set sales_open = true where slug = 'jesse-cook-wroclaw-2027';
-- uruchomienie sprzedaży chóru NFM
update event_seats set status = 'available'
 where status = 'blocked' and seat_id in (select id from seats where section = 'Chór');
-- sprzedaż i przychód
select e.slug, count(*) filter (where es.status = 'sold') sprzedane, count(*) wszystkie
  from event_seats es join events e on e.id = es.event_id group by 1;
select e.slug, sum(o.total_grosze)/100 przychod_zl from orders o join events e on e.id = o.event_id where o.status = 'paid' group by 1;
-- zamówienia do ręcznego zwrotu
select id, email, total_grosze, provider_payment_id from orders where status = 'conflict';
```

Zwrot: zrób go w panelu bramki, potem `update orders set status='refunded' where id=…; update tickets set status='void' where order_id=…; update event_seats set status='available', order_id=null where order_id=…;`

## Rozwój lokalny

```bash
cp .env.example .env.local   # uzupełnij
npm install
npm run dev
npm test                     # logika bazy (Postgres w pamięci) + generowanie PDF
```

Lokalnie bramki nie mogą wysłać webhooka na `localhost`; strona zamówienia sama sprawdza status płatności w bramce, więc zakup testowy i tak się domknie.

Dane sal są w `data/halls.json`; `npm run seed:generate` odtwarza z nich `supabase/seed.sql`.

## Znane ograniczenia (do kolejnej wersji)

- Brak panelu admina: ceny, zwroty i raporty przez SQL Editor (wyżej).
- Brak ochrony przed botami blokującymi miejsca: przed dużą sprzedażą włącz Vercel Firewall / limit zapytań na `/api/holds` albo dodaj Cloudflare Turnstile.
- Brak przycisków Apple/Google Wallet na biletach.
- Plan NFM jest schematyczny (liczby i numeracja miejsc zgodne z planem sali, położenie przybliżone); plan Filharmonii odwzorowuje oryginał.
