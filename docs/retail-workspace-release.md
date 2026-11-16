# JITU AI Retail Workspace — release scope

**Design direction:** Clear Ledger (selected by the product owner)
**Implementation:** additive Next.js route at /retail
**Data:** one per-business retail_workspace record scoped to the authenticated JITU user
**Database migrations:** none

## Included

- Responsive retail workspace navigation and dashboard.
- English and Bangla UI selection.
- Multiple retail business workspaces for one signed-in user.
- Product catalogue, opening inventory, low-stock indicators and confirmed stock receiving.
- Supplier directory and confirmed purchase receipts for stock-tracked products, including supplier/product snapshots, quantity, current product cost and stock movement history.
- Recorded supplier payables from purchase receipts plus an optional verified opening balance. Opening balances and supplier payment records wait for human approval. Users must record only payments already sent; approval updates JITU bookkeeping and does not transfer funds.
- Stock movement history for opening stock, POS sales, delivery-order reservations, cancelled-order returns, restocks and purchase receipts. The log begins with this release; earlier changes are not reconstructed.
- Point of sale with quantity checks, an explicit checkout confirmation, inventory reduction, order creation and customer purchase totals.
- Delivery orders that reserve stock, return reserved stock after a confirmed cancellation, and update sales and CRM when fulfilled.
- Orders with human-confirmed status changes.
- Customer book with optional phone numbers and purchase totals.
- Basic income, expense and due entries, pending review, and explicit approval or dismissal.
- Business Brain endpoint that authenticates the caller, loads only the selected user's selected retail workspace, omits personal contact details, computes sales, bookkeeping, received-purchase and recorded supplier payable totals server-side, and sends a bounded summary to the configured Gemini provider. It distinguishes a stock receipt from an actual payment and reports that supplier balances may be incomplete.
- Plugin directory linking to the existing integration center. Unconfigured external services are clearly marked as requiring setup.
- Existing PWA and account authentication are reused.

## Guardrails and data boundaries

- New workspace data uses the existing authenticated /api/data path and a new isolated record kind. Existing ledger, orders, shop, products, and legacy NULL-owner rows are not modified.
- No production schema, migration history, or existing data was changed.
- POS checkout records a sale only after an explicit owner confirmation. It does not charge a payment provider.
- Delivery orders remain unpaid until an already received customer payment is submitted and approved. Approval updates the bookkeeping balance; it does not transfer money.
- Accounting entries are bookkeeping records only; review does not transfer money or send customer messages.
- Supplier balances include only receipts and approved opening-balance/payment records available in the selected workspace. They are not bank reconciled, and historical supplier balances must be entered as verified opening balances.
- Business Brain can analyze and recommend. It has no action execution tools.
- The existing record API still enforces the signed-in user ID. The Business Brain endpoint repeats the ownership filter on the server.

## Remaining platform work

- Organization membership, staff invites, role-based permissions, and multi-branch memberships require a reviewed database tenancy migration. Production migration history is incomplete; see universal-business-os-architecture.md.
- Each workspace currently represents one branch. The stock history, purchase receipts and supplier records are stored inside the workspace JSON payload; branch-level inventory, transfers, purchase orders, partial deliveries, supplier credit reconciliation and a normalized immutable stock ledger are not included.
- Accounting is a lightweight cashbook, not double-entry accounting, tax reporting, bank reconciliation, or a full audit ledger.
- bKash/Nagad transactions, courier APIs, WhatsApp, and provider OAuth are not connected by this release.
- Returns/refunds, receipts/printers, barcode scanner hardware, offline POS conflict resolution, and fine-grained staff permissions still need separate implementation and validation.
- PRs #47, #48 and #49 have successful Vercel production deployment checks. Interactive signed-in POS, payment review, Business Brain and cloud-sync flows have not been end-to-end verified with a test account.

## Validation record

- `npm run build` passed for PRs #47, #48 and #49 using dedicated Next.js output directories to avoid OneDrive-managed `.next` file locks.
- `npm run lint` passed with no errors; one pre-existing navigation warning remains in `app/oauth-buttons.tsx`.
- Vercel checks passed for each merged production commit.
- `npm test` runs the complete `tests/*.test.mjs` suite, including auth, rate limits, retail metrics, purchase receipts, supplier balances, Facebook permissions and Bangla/Banglish auto-reply safety.
- Facebook auto-reply safety tests confirm Banglish price, stock, delivery, refund, complaint and contact requests fail closed while a routine greeting can still match an approved FAQ.
- Current verification: dedicated-output `npm run build`, `npx tsc --noEmit`, full `npm run lint`, and `git diff --check` passed.
- Supplier payable update verification: `npm test` passed (27/27), full lint and TypeScript checks passed, and a dedicated-output production build completed. Digital products excluded from stock-tracked units and low-stock totals in Business Brain.
- New Vercel Preview deployments use non-production Supabase credentials and a separate app encryption key; production secret values remain production-scoped. The `codex/facebook-ai-auto-replies` Preview also uses branch-scoped Gemini configuration and the stable branch alias for auth redirects. `jituai.host` remains on the existing `main` deployment. Older Preview deployments retain the environment snapshot they were built with and should be redeployed before further use.
