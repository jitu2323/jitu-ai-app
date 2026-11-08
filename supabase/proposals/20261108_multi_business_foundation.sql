-- JITU AI — Multi-business schema proposal (NOT A MIGRATION)
-- Date: 2026-11-08
--
-- SAFETY:
-- - This file is intentionally stored under supabase/proposals/, not supabase/migrations/.
-- - Do NOT run it against production or add it to the migration history yet.
-- - First reconcile the two migration-history entries missing from the repository:
--     secure_records_per_user_access
--     restore_records_primary_key_and_clean_index
-- - Test on an isolated database before converting this proposal into a real migration.
-- - Existing records with NULL user_id must remain untouched; this proposal does not backfill ownership.
--
-- Access model:
-- - New tenancy tables are server-managed. No client write policies are created.
-- - RLS is enabled on every new public table.
-- - Authenticated users may read only organizations/businesses/branches they belong to.
-- - All writes must go through server routes that validate the Supabase user session,
--   organization membership, role, business membership and branch relationship.
-- - Never trust a business_id or branch_id supplied by the browser without re-checking it.

begin;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  slug text unique check (slug is null or slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'manager', 'staff', 'viewer')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 120),
  business_type text not null default 'retail',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id)
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 120),
  code text,
  address jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id)
);

create unique index if not exists branches_business_code_unique
  on public.branches (business_id, code)
  where code is not null;

create index if not exists organization_members_user_org_idx
  on public.organization_members (user_id, organization_id);

create index if not exists businesses_organization_idx
  on public.businesses (organization_id, created_at);

create index if not exists branches_business_active_idx
  on public.branches (business_id, is_active, name);

-- Additive compatibility columns only. Existing records are not reassigned.
alter table public.records
  add column if not exists business_id uuid,
  add column if not exists branch_id uuid;

-- A branch must belong to the same business referenced by the record.
alter table public.records
  drop constraint if exists records_branch_requires_business_check;
alter table public.records
  add constraint records_branch_requires_business_check
  check (branch_id is null or business_id is not null);

alter table public.records
  drop constraint if exists records_business_id_fkey;
alter table public.records
  add constraint records_business_id_fkey
  foreign key (business_id) references public.businesses(id) on delete restrict;

alter table public.records
  drop constraint if exists records_branch_business_fkey;
alter table public.records
  add constraint records_branch_business_fkey
  foreign key (branch_id, business_id)
  references public.branches(id, business_id)
  on delete restrict;

create index if not exists records_business_kind_updated_idx
  on public.records (business_id, kind, updated_at desc)
  where business_id is not null;

create index if not exists records_branch_updated_idx
  on public.records (branch_id, updated_at desc)
  where branch_id is not null;

-- Defense in depth. These tables are server-managed in this release.
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.businesses enable row level security;
alter table public.branches enable row level security;

-- Remove any accidental broad grants; the service role remains the server-side access path.
revoke all on table public.organizations from anon, authenticated;
revoke all on table public.organization_members from anon, authenticated;
revoke all on table public.businesses from anon, authenticated;
revoke all on table public.branches from anon, authenticated;

-- Read policies are included for a later explicitly-granted authenticated read path.
-- No INSERT/UPDATE/DELETE policies are defined: client-side writes are denied.
drop policy if exists organizations_member_read on public.organizations;
create policy organizations_member_read
  on public.organizations
  for select to authenticated
  using (
    exists (
      select 1
      from public.organization_members om
      where om.organization_id = organizations.id
        and om.user_id = (select auth.uid())
    )
  );

drop policy if exists organization_members_self_or_admin_read on public.organization_members;
create policy organization_members_self_or_admin_read
  on public.organization_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.organization_members viewer
      where viewer.organization_id = organization_members.organization_id
        and viewer.user_id = (select auth.uid())
        and viewer.role in ('owner', 'admin')
    )
  );

drop policy if exists businesses_member_read on public.businesses;
create policy businesses_member_read
  on public.businesses
  for select to authenticated
  using (
    exists (
      select 1
      from public.organization_members om
      where om.organization_id = businesses.organization_id
        and om.user_id = (select auth.uid())
    )
  );

drop policy if exists branches_member_read on public.branches;
create policy branches_member_read
  on public.branches
  for select to authenticated
  using (
    exists (
      select 1
      from public.businesses b
      join public.organization_members om on om.organization_id = b.organization_id
      where b.id = branches.business_id
        and om.user_id = (select auth.uid())
    )
  );

comment on table public.organizations is
  'JITU AI tenant root. Writes are server-managed and membership-checked.';
comment on table public.organization_members is
  'Organization membership and coarse roles. Never authorize from user-editable metadata.';
comment on table public.businesses is
  'A business workspace owned by an organization.';
comment on table public.branches is
  'A physical or logical branch belonging to exactly one business.';
comment on column public.records.business_id is
  'Nullable tenant scope. NULL legacy rows are intentionally left unassigned.';
comment on column public.records.branch_id is
  'Nullable branch scope; when present it must belong to records.business_id.';

commit;

-- Suggested post-apply verification (run manually in an isolated test database):
-- select tablename, rowsecurity from pg_tables
-- where schemaname = 'public'
--   and tablename in ('organizations','organization_members','businesses','branches','records');
-- select column_name, is_nullable, data_type
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'records'
--   and column_name in ('user_id','business_id','branch_id');
-- select count(*) as legacy_unassigned_records
-- from public.records where user_id is null and business_id is null;
