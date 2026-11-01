-- Facebook Page connections for JITU AI.
-- Tokens are encrypted by the application before they reach this table.
create table if not exists public.facebook_connections (
  id uuid primary key default gen_random_uuid(),
  fb_user_id text not null,
  page_id text not null,
  page_name text not null,
  page_token_encrypted text not null,
  tasks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (fb_user_id, page_id)
);
alter table public.facebook_connections enable row level security;
-- No client-side policies: access only through the server-side Supabase secret key.
create index if not exists facebook_connections_user_idx on public.facebook_connections (fb_user_id);
