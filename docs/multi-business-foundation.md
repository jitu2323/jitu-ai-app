# JITU AI Multi-Business Foundation

## Status

Architecture and safety plan only. This document does not apply a database migration, change production data, or alter deployment settings.

## Goal

Allow one JITU AI login to manage multiple businesses and branches while keeping every business record isolated by an explicit organization/business membership model.

Target hierarchy:

`User → Organization → Business → Branch`

- A user may belong to more than one organization.
- An organization may contain one or more businesses.
- A business may contain one or more branches.
- Organization membership carries a role; business and branch access must be checked server-side.
- A selected business is a UI context, not an authorization credential.

## Current-state audit (2026-11-08)

- `public.records` currently has `kind`, `id`, `data`, `updated_at`, nullable `user_id`, and identity primary key `record_key`.
- RLS is enabled on `records`. Existing policies restrict SELECT/DELETE to `auth.uid() = user_id`, INSERT to `user_id = auth.uid()`, and UPDATE to the same owner in both USING and WITH CHECK.
- The production `records` table currently contains 3 rows: 1 `orders` row with NULL `user_id`, 1 `shop` row with NULL `user_id`, and 1 `shop` row with a non-NULL `user_id`. The unassigned rows' ownership is unknown.
- The existing `/api/data` routes authenticate the cookie session and then query the service-key REST API with an explicit `user_id` filter. They do not currently accept or enforce a business/branch context.
- `facebook_connections` and `facebook_events` have RLS enabled and no browser policies. Their current access is intended to remain server-only. Both tables have an `app_user_id` foreign key to `auth.users`.
- Supabase migration history includes five entries. Two historical records-security migration files are not present in the current GitHub `main` migration directory, so their SQL must not be reconstructed or reapplied blindly.

## Proposed additive data model

### `organizations`

- `id uuid primary key default gen_random_uuid()`
- `name text not null`
- `created_by uuid not null references auth.users(id)`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

An organization is the tenant/security boundary for shared business workspaces.

### `organization_members`

- `organization_id uuid not null references organizations(id) on delete cascade`
- `user_id uuid not null references auth.users(id) on delete cascade`
- `role text not null check (role in ('owner','admin','manager','staff','viewer'))`
- `created_at timestamptz not null default now()`
- Primary key: `(organization_id, user_id)`

New organizations are created with the authenticated creator as the initial owner. Invitations and role changes must be performed by a server route that validates the actor's membership and role.

### `businesses`

- `id uuid primary key default gen_random_uuid()`
- `organization_id uuid not null references organizations(id) on delete cascade`
- `name text not null`
- `business_type text`
- `currency text not null default 'BDT'`
- `timezone text not null default 'Asia/Dhaka'`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

### `branches`

- `id uuid primary key default gen_random_uuid()`
- `business_id uuid not null references businesses(id) on delete cascade`
- `name text not null`
- `address text`
- `is_default boolean not null default false`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

Add indexes for all membership and parent foreign-key lookup paths. Enable RLS on every new table. Browser-facing policies must not treat authentication alone as tenant authorization. Server routes use the service key and therefore must independently verify the signed-in user, organization membership, role, and requested business/branch relationship before every read or write.

## Existing records migration strategy

1. Add a nullable `business_id` column to `public.records` referencing `businesses(id)`; do not make it NOT NULL in the first migration.
2. Keep the current `user_id` ownership column and existing RLS policies during the transition.
3. Update the server data API to require a valid business context for new business-scoped records and verify membership before using the service key.
4. Do not auto-assign any existing record to a business.
5. Preserve the two records with NULL `user_id`; their ownership is unknown. Preserve the existing user-owned row too; ask the user to choose which business should own it before backfilling.
6. Only after all data paths are business-aware and ownership has been reviewed should a later migration consider stricter constraints or removal of legacy ownership logic.

## API and UI rollout

1. Add organization/business/branch tables and RLS policies in a reviewed migration.
2. Add server-only organization/business CRUD routes with strict session and membership checks.
3. Add a business selector and a first-business setup flow. Persist selected context per signed-in user, but revalidate it on the server for every request.
4. Extend `/api/data` and `useSynced` to include business context; do not trust a client-supplied business ID without checking membership.
5. Add branch context after business scoping is verified.
6. Update dashboard KPIs to show only the selected business/branch's records.
7. Add organization invitations and role management only after the base access model passes isolation tests.

## Security and acceptance tests

- User A cannot list, read, update, or delete User B's organization, business, branch, membership, or records.
- A user cannot gain access by changing a business or branch ID in a request.
- A manager/staff/viewer cannot perform owner/admin-only operations.
- An organization member cannot access a business outside their organization.
- Every service-key route performs an explicit server-side membership/role check; RLS alone does not protect service-key requests.
- Existing `records` remain accessible exactly as before until a deliberate, reviewed migration maps them to a business.
- Facebook token/event routes remain server-only and account-isolated.
- No production data is deleted or silently reassigned.

## Change-control constraints

- Use a feature branch and pull request.
- Generate migration filenames with the Supabase CLI's migration command; do not invent or reuse historical filenames.
- Test the migration and RLS policies in a disposable Supabase branch/project before production.
- Do not apply schema changes to the production Supabase project without explicit approval.
- Do not merge or deploy without explicit approval.
