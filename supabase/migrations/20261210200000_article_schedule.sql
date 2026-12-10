-- Artykuły do publikacji: decyzja z panelu (zatwierdzony / wstrzymany / odrzucony) i termin publikacji.
-- Treść szkiców jest w repozytorium (src/content/artykuly); tu tylko stan i termin.
create table if not exists article_schedule (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,120}$'),
  status text not null check (status in ('approved', 'paused', 'rejected')),
  publish_at timestamptz,
  decided_by text,
  decided_at timestamptz not null default now(),
  note text,
  check (status <> 'approved' or publish_at is not null)
);
alter table article_schedule enable row level security;
