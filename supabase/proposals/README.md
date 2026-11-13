# Development database baseline

`dev-records-baseline.sql` bootstrapped the existing `public.records` JSONB store on the isolated `jitu-ai-dev` Supabase project. The migration is already recorded there under `202611120001_dev_records_baseline`.

This is a development-only baseline, not a production migration. Production already has `public.records`, its per-user indexes, and row-level security policies. Do not run this SQL against production or move it into `supabase/migrations`; it would attempt to recreate existing infrastructure. Use reviewed, additive migrations for future production schema changes.
