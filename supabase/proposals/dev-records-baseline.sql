-- Baseline schema for the per-user record store used by app/api/data.
-- Keep the user/kind/id key for PostgREST upserts and the record key for the table primary key.
create table public.records (
  record_key bigint generated always as identity primary key,
  kind text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  user_id uuid
);

create unique index records_user_kind_id_unique
  on public.records (user_id, kind, id);

alter table public.records enable row level security;
