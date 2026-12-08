# CLAUDE.md – system biletowy Jesse Cook

- Next.js 15 App Router + TypeScript, Supabase (Postgres) przez klucz service_role tylko na serwerze (`src/lib/db.ts`).
- Cała logika rezerwacji i płatności jest w SQL: `supabase/migrations/*.sql` (`hold_seats`, `create_order`, `mark_order_paid`, `mark_order_failed`, `scan_ticket`). Nie przenoś jej do TypeScriptu – blokady wierszy chronią przed podwójną sprzedażą.
- Cena zawsze liczona w bazie, nigdy z danych przeglądarki. Kwoty w groszach (int).
- Zmiany schematu: nowy plik migracji, nie edytuj istniejącego po wdrożeniu.
- Płatności: `src/lib/payments/{mollie,stripe}.ts` za wspólnym interfejsem; stan płatności zawsze pobierany z API bramki (`syncPayment`), nie z treści webhooka.
- Testy: `npm test` (PGlite – Postgres w pamięci). Każda zmiana w SQL wymaga testu w `tests/db.test.ts`.
- Teksty dla klientów po polsku.
