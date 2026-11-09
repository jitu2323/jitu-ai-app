-- Restored from the applied Supabase migration history.
-- This migration is already applied to the linked JITU-AI project.
-- Do not re-run it manually against production.

alter table public.records drop constraint if exists records_pkey;
create unique index if not exists records_user_kind_id_key on public.records (user_id, kind, id);
create index if not exists records_user_id_kind_updated_idx on public.records (user_id, kind, updated_at desc);
drop policy if exists "Users can read own records" on public.records;
drop policy if exists "Users can insert own records" on public.records;
drop policy if exists "Users can update own records" on public.records;
drop policy if exists "Users can delete own records" on public.records;
create policy "Users can read own records" on public.records for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert own records" on public.records for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own records" on public.records for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own records" on public.records for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.records to authenticated;
