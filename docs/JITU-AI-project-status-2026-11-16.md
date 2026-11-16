# JITU AI project status — 2026-11-16

## Current release state

- Production remains on the existing `main` deployment at [jituai.host](https://jituai.host). The work in this report has not been merged into `main` or deployed to production.
- Retail improvements are on `codex/facebook-ai-auto-replies`, commit `5d2a841` (`Add supplier payable tracking and review`).
- Vercel reported the commit's isolated Preview deployment as **READY**: [open Preview](https://jitu-ai-qgzyp3u9e-jobayerislam6743-9688.vercel.app). It uses the non-production Preview environment described in the release notes.
- The local production build, lint, TypeScript check and complete synthetic test suite passed. The built `/retail` and `/login` routes returned HTTP 200 locally; unauthenticated `/api/data` and `/api/business-brain` returned HTTP 401.
- A signed-in browser check could not be completed in this environment. External preview/live HTTP fetches were unavailable, so the local route smoke check is not evidence of deployed UI or cloud-sync behavior.

## Retail slice available in the code

- Responsive Retail workspace with English/Bangla selection, dashboard, POS, inventory, orders, customers, bookkeeping, Business Brain and integration directory.
- Confirmed sales, delivery/order stock reservation, cancellation stock return, stock receipts, supplier directory and movement history.
- Supplier payable calculation from recorded receipts and approved opening balances, less approved supplier payments. Opening balances and payments wait for human approval. Recording or approving a payment never sends money.
- Business Brain reads the signed-in user's selected retail workspace, omits customer contact details, computes totals on the server and only analyzes/recommends; it has no execution tools. Its supplier figures are limited to records in this workspace.
- Digital products without stock tracking are omitted from low-stock and on-hand unit counts.

## Work still required before a public retail launch

1. **Authenticated end-to-end verification:** use a dedicated test account to verify signup/email confirmation, login/logout/session refresh, password recovery, Google OAuth, Retail writes/cloud sync, POS, supplier approvals, and Gemini answers. Do not use production transactions as test data.
2. **Meta Page Moderator production verification:** use a test Page to confirm OAuth, Page selection, webhook verification/event receipt, drafts and approval actions. Meta App Review/Advanced Access and Business Verification may be required before serving users outside app roles. Auto-reply stays off until the Page owner configures it and completes those checks.
3. **Real plugin lifecycle:** the Retail integration directory is informational. WhatsApp, bKash/Nagad payments, courier APIs and Google Sheets sync are not connected. A general plugin registry with per-user settings, permission scopes, server enforcement and audit events remains unimplemented.
4. **Accounting controls:** supplier and cashbook balances are workspace bookkeeping only. Double-entry journals, tax reporting, bank reconciliation, supplier-credit reconciliation, immutable audit records and real transfers are not implemented.
5. **Team and branch tenancy:** accounts currently own their records; there are no organization memberships, staff invites, role permissions or shared multi-branch inventory. A reviewed and isolated migration/rollback plan is required before designing production schema changes.
6. **Retail operations follow-up:** returns/refunds, receipt printing, barcode hardware and reliable offline conflict resolution are not implemented.

## Production and data guardrails

- No production Supabase schema, records, migration history, environment values, Meta settings or deployment was changed for commit `5d2a841`.
- Legacy records with no confirmed owner must remain untouched.
- The Preview uses a separate development Supabase project and must not hold real business data.
- The current feature branch should not be described as live until it is reviewed, merged and its production deployment is independently confirmed.

## Verification commands

- `npm test` — 27 tests passed.
- `npm run lint` — passed.
- `npx tsc --noEmit` — passed.
- `JITU_NEXT_DIST_DIR=.next-codex-retail npm run build` — passed on the Windows development machine.
- Local route/auth-boundary smoke check — `/retail` 200, `/login` 200, unauthenticated `/api/data` 401, unauthenticated `/api/business-brain` 401.
