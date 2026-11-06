-- Verified Meta webhook events received by JITU AI.
create table if not exists public.facebook_events (
  id bigint generated always as identity primary key,
  page_id text not null,
  object text not null,
  event jsonb not null,
  received_at timestamptz not null default now()
);
alter table public.facebook_events enable row level security;
-- No browser policies: webhook and server routes use the server-side secret key.
create index if not exists facebook_events_page_received_idx on public.facebook_events (page_id, received_at desc);
