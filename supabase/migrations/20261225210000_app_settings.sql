-- Ustawienia zmieniane z panelu (np. PIN do skanera jako skrót scrypt). Dostęp tylko przez klucz serwisowy.
create table if not exists app_settings (
  key         text primary key,
  value       text not null,
  updated_at  timestamptz not null default now(),
  updated_by  text
);
alter table app_settings enable row level security;
