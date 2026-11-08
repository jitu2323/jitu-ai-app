# JITU AI — Supabase migration-history reconciliation audit

**Date:** 2026-11-08  
**Scope:** Read-only inspection of the JITU-AI production database and the GitHub `main` migration directory.  
**Result:** Migration history is not safe to repair or replay yet. No database changes were made.

## 1. Remote migration history

The Supabase migration history currently contains these five entries:

| Remote version | Recorded name |
|---|---|
| `20261101121227` | `202611010001_facebook_connections` |
| `20261101121313` | `202611010002_facebook_events` |
| `20261103105433` | `secure_records_per_user_access` |
| `20261103105447` | `restore_records_primary_key_and_clean_index` |
| `20261105065854` | `facebook_account_isolation` |

## 2. Version-controlled SQL files on GitHub main

The repository contains these three SQL files:

- `202611010001_facebook_connections.sql`
- `202611010002_facebook_events.sql`
- `20261105065854_facebook_account_isolation.sql`

The first two filenames have timestamp prefixes `202611010001` and `202611010002`, while the corresponding remote history versions are `20261101121227` and `20261101121313`. Supabase migration comparison uses timestamps, so these are not an exact timestamp match. The third file matches remote version `20261105065854`.

The remote history entries `20261103105433` and `20261103105447` have no corresponding SQL files in the current repository.

## 3. Read-only database state observed

### `public.records`

- RLS is enabled.
- Current policies: authenticated users can SELECT, INSERT, UPDATE and DELETE only rows where `user_id = auth.uid()`. UPDATE has both `USING` and `WITH CHECK`.
- Current primary key: `record_key`.
- `record_key` is an identity column with generation `ALWAYS`.
- Current indexes include:
  - `records_user_id_kind_updated_idx` on `(user_id, kind, updated_at DESC)`
  - `records_user_kind_id_unique` unique on `(user_id, kind, id)`
- There are three records. Two have `user_id IS NULL`; they must remain unassigned until ownership is confirmed.
- There are currently no `business_id` or `branch_id` columns.

These observations confirm important current outcomes, but they do not reproduce the exact SQL or historical intent of the two missing migrations.

### Facebook isolation

The current database has `app_user_id` on both Facebook tables, foreign keys to `auth.users(id)` with `ON DELETE CASCADE`, and account-scoped indexes. `facebook_connections` has a unique index on `(app_user_id, page_id)`. The repository's `20261105065854_facebook_account_isolation.sql` matches the remote version and its observed schema effects.

## 4. Why no automatic repair was performed

The Supabase migration-history table stores the remote version and name, not the original migration SQL. The two missing migration files cannot be recovered from that table.

The present schema confirms some effects, but recreating the historical SQL from end-state metadata would be an inference. In particular, the records primary-key/index migration's original cleanup operations cannot be established from the current indexes alone.

Supabase's `migration repair` command changes migration tracking only; it does not apply or reverse SQL. Marking versions applied/reverted without first recovering or intentionally replacing the migration source would hide the underlying source-control drift rather than safely resolve it.

The first two Facebook file timestamp mismatches also need correction in a coordinated baseline plan. Do not simply rename them or run `migration repair` against production without a clean local replay and explicit review.

## 5. Required next steps

1. Recover the two missing SQL scripts from the original developer machine, backup, historical Git commit/PR, or other source of truth.
2. Decide whether to preserve the original migration versions or create a documented schema-baseline/snapshot strategy. The current repository does not contain a complete clean-reset history for the existing `records` table.
3. Align the first two Facebook migration filenames with the remote history in a reviewed migration-history plan.
4. Validate the complete migration set against a disposable PostgreSQL database. Supabase Branching is unavailable on this project's current Free plan.
5. Only after a successful clean replay, propose any production history repair or schema change for explicit approval.

## 6. Change-control confirmation

- No SQL was executed that changes production schema or data.
- No migration history entry was inserted, deleted, renamed or repaired.
- No existing records were reassigned or deleted.
- No PR was merged and no production deployment was initiated.
