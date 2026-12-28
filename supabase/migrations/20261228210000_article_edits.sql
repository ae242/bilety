-- Poprawki artykułów z panelu. Oryginał zostaje w repozytorium (src/content/artykuly); wiersz tutaj go zastępuje.
create table if not exists article_edits (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,120}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and coalesce(jsonb_typeof(data -> 'body'), '') = 'array' and coalesce(data ->> 'title', '') <> ''),
  updated_by text,
  updated_at timestamptz not null default now()
);
alter table article_edits enable row level security;
