-- Restored from the applied Supabase migration history.
-- This migration is already applied to the linked JITU-AI project.
-- Do not re-run it manually against production.

alter table public.records add column if not exists record_key bigint generated always as identity;
do $$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.records'::regclass and contype='p') then
    alter table public.records add constraint records_pkey primary key (record_key);
  end if;
end
$$;
drop index if exists public.records_user_kind_id_key;
