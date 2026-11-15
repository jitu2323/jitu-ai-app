-- Isolated, owner-scoped storage for opt-in Messenger FAQ auto-replies.
-- The composite primary key is required for atomic upsert and webhook deduplication.
begin;

create table if not exists public.facebook_auto_reply_records (
  app_user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in (
    'facebook_auto_reply',
    'facebook_auto_reply_delivery',
    'facebook_auto_reply_sender_cooldown'
  )),
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (app_user_id, kind, id)
);

create index if not exists facebook_auto_reply_records_cleanup_idx
  on public.facebook_auto_reply_records (app_user_id, updated_at);

alter table public.facebook_auto_reply_records enable row level security;
-- Keep this table server-only, matching the existing Facebook integration tables.
-- With RLS enabled and no browser policies, the authenticated/anon clients cannot access it.
grant all on public.facebook_auto_reply_records to service_role;

commit;
