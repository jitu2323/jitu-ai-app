-- Scope Facebook Page connections and webhook events to the authenticated JITU AI account.
-- The tables were verified empty before this migration; no existing rows require backfill.
begin;

alter table public.facebook_connections
  add column app_user_id uuid;

alter table public.facebook_events
  add column app_user_id uuid;

alter table public.facebook_connections
  add constraint facebook_connections_app_user_id_fkey
  foreign key (app_user_id) references auth.users(id) on delete cascade;

alter table public.facebook_events
  add constraint facebook_events_app_user_id_fkey
  foreign key (app_user_id) references auth.users(id) on delete cascade;

alter table public.facebook_connections
  alter column app_user_id set not null;

alter table public.facebook_events
  alter column app_user_id set not null;

-- The old uniqueness rule prevented the same Page from being connected by
-- separate JITU AI accounts. Uniqueness is now scoped to the JITU AI account.
alter table public.facebook_connections
  drop constraint facebook_connections_fb_user_id_page_id_key;

create unique index facebook_connections_app_user_page_uidx
  on public.facebook_connections (app_user_id, page_id);

create index facebook_connections_app_user_fb_user_idx
  on public.facebook_connections (app_user_id, fb_user_id);

create index facebook_events_app_user_page_received_idx
  on public.facebook_events (app_user_id, page_id, received_at desc);

commit;
