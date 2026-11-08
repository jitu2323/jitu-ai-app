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
- Point of sale with quantity checks, an explicit checkout confirmation, inventory reduction, order creation and customer purchase totals.
- Delivery orders that reserve stock, return reserved stock after a confirmed cancellation, and update sales and CRM when fulfilled.
- Orders with human-confirmed status changes.
- Customer book with optional phone numbers and purchase totals.
- Basic income, expense and due entries, pending review, and explicit approval or dismissal.
- Business Brain endpoint that authenticates the caller, loads only the selected user's selected retail workspace, omits customer names and phone numbers, and sends a bounded summary to the configured Gemini provider.
- Plugin directory linking to the existing integration center. Unconfigured external services are clearly marked as requiring setup.
- Existing PWA and account authentication are reused.

## Guardrails and data boundaries

- New workspace data uses the existing authenticated /api/data path and a new isolated record kind. Existing ledger, orders, shop, products, and legacy NULL-owner rows are not modified.
- No production schema, migration history, or existing data was changed.
- POS checkout records a sale only after an explicit owner confirmation. It does not charge a payment provider.
- Accounting entries are bookkeeping records only; review does not transfer money or send customer messages.
- Business Brain can analyze and recommend. It has no action execution tools.
- The existing record API still enforces the signed-in user ID. The Business Brain endpoint repeats the ownership filter on the server.

## Remaining platform work

- Organization membership, staff invites, role-based permissions, and multi-branch memberships require a reviewed database tenancy migration. Production migration history is incomplete; see universal-business-os-architecture.md.
- Each workspace currently represents one branch. Branch-level stock, transfers, purchasing, supplier management, and stock-movement audit history are not included.
- Accounting is a lightweight cashbook, not double-entry accounting, tax reporting, bank reconciliation, or a full audit ledger.
- bKash/Nagad transactions, courier APIs, WhatsApp, and provider OAuth are not connected by this release.
- Returns/refunds, receipts/printers, barcode scanner hardware, offline POS conflict resolution, and fine-grained staff permissions still need separate implementation and validation.
- The local preview in this checkout has no Supabase/Gemini environment variables. Authentication and cloud sync must be verified in the Vercel preview against the connected JITU project before promoting production.

## Validation record

- npm run build completed successfully using a dedicated .next-retail-final output directory to avoid the OneDrive-managed .next cloud placeholder.
- npm run lint completed with no errors; one pre-existing navigation warning remains in app/oauth-buttons.tsx.
- No test suite was added or run.
