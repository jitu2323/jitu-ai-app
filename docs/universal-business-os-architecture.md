# JITU AI — Universal Business OS Architecture

**Status:** Architecture baseline and read-only audit  
**Date:** 2026-11-08  
**Product direction:** SMB-first, Retail-first, Web/PWA-first, hybrid AI automation  
**Production:** https://jituai.host

## 1. Product goal

JITU AI will evolve from a collection of AI utilities into a secure, multi-business operating system. A business owner should be able to manage daily operations from one workspace and ask the Business Brain questions in Bangla or English.

The first release targets small and medium retail businesses in Bangladesh: mobile shops, clothing stores, electronics shops and grocery stores. The architecture must later support restaurants, e-commerce, agencies, wholesale and enterprise use cases without rebuilding the core.

## 2. Product principles

- Extend the existing Next.js application; do not rebuild from scratch.
- Preserve existing working tools and customer data.
- Support multiple businesses per user and multiple branches per business.
- Keep routine, low-risk analysis automatic.
- Require explicit approval for financial, customer-facing and destructive actions.
- AI drafts are not sent or executed until an authorized user approves.
- Every sensitive action must be permission-checked and audited.
- Never expose provider secrets to the browser.
- Enforce tenant isolation on the server and at the database boundary.

## 3. Target module map

### Core platform
1. Identity and access
2. Organization, business and branch setup
3. Role-based permissions
4. Dashboard and notifications
5. Audit log and approval center

### Retail operations
6. POS and sales
7. Product catalogue
8. Inventory and stock movements
9. Purchase and suppliers
10. Orders and delivery
11. Customers and CRM
12. Cash, dues and accounting reports

### AI and growth
13. JITU AI Business Brain
14. Business reports and recommendations
15. Marketing and social channels
16. Customer support inbox
17. Documents, invoices and OCR
18. Automation rules
19. Plugin and integration center

### Expansion
20. Employee and HR management
21. Multi-branch controls
22. Industry-specific modules
23. Enterprise administration and reporting

## 4. Business Brain architecture

The Business Brain must be grounded in authorized business data, not only the current chat transcript.

Request flow:

1. Authenticate the user.
2. Resolve the active organization, business and branch.
3. Load only the data the user is permitted to access.
4. Classify the request as question, analysis, draft or action.
5. Retrieve relevant business records and compute exact figures server-side.
6. Ask the model to explain or prepare a structured action proposal.
7. Validate proposed action against schema, permission and business rules.
8. Request human approval for sensitive actions.
9. Execute through a narrow server-side tool.
10. Record the result and audit event.

The model must not receive unrestricted database credentials or arbitrary SQL access.

### Initial Business Brain capabilities
- Sales, expense and due summaries
- Product and stock questions
- Low-stock and reorder suggestions
- Customer purchase history
- Order status summaries
- Daily and monthly business reports
- Draft marketing content and customer replies

### Approval policy
- Read-only reports and calculations: automatic.
- Drafts and recommendations: automatic draft only.
- Stock changes, discounts and order changes: permission-based confirmation.
- Payments, refunds, accounting adjustments, external messages and destructive actions: explicit approval by an authorized role.

## 5. Tenant and identity model

Target hierarchy:

User → Organization → Business → Branch

An organization can contain one or more businesses. A business can contain one or more branches. Users join organizations through memberships and receive roles with explicit permissions.

Proposed core entities:
- profiles
- organizations
- organization_members
- businesses
- business_members
- branches
- roles / role_permissions
- invitations

Every business-owned operational record must carry a business_id. Branch-scoped records should also carry branch_id. Server-side authorization must verify membership and permission for every read and write. Database RLS must enforce the same ownership boundary wherever direct client access is allowed.

## 6. Proposed normalized retail data domains

### Catalogue and inventory
- product_categories
- products
- product_variants
- warehouses (optional for first retail release)
- stock_levels
- stock_movements

### Sales and payments
- sales
- sale_items
- payments
- payment_allocations
- refunds
- cash_sessions

### Purchasing
- suppliers
- purchase_orders
- purchase_order_items
- goods_receipts
- supplier_payments

### Customers and orders
- customers
- customer_addresses
- customer_notes
- orders
- order_items
- deliveries

### Finance
- accounts
- transactions
- expenses
- expense_categories
- journal_entries (when double-entry accounting is introduced)

### AI and automation
- ai_conversations
- ai_messages
- ai_action_proposals
- approval_requests
- audit_logs
- automation_rules
- automation_runs
- integrations
- integration_events

This is a target model, not an instruction to create every table immediately. Introduce only the tables needed for a tested MVP slice.

## 7. Retail MVP release sequence

### Release 0 — Foundation (partially implemented)
- Email/password account signup and login, session cookies, OAuth callback, and password-reset routes are present in main.
- Google and GitHub OAuth buttons are enabled in the login UI. Facebook account-login is still disabled in the UI; it is separate from Facebook Page Moderator.
- Per-user records access and local account-scoped cache protections are present.
- Migration source reconciliation has been completed in PR #37: the two previously missing applied records migration SQL files were restored from the live migration history. Do not replay these migrations against production.
- Organization/business/branch membership and role-based access are not implemented yet.

### Release 1 — Daily retail operations (first usable slice present)
- The /retail workspace includes POS, inventory/product management, orders, customers, basic accounts, and a Business Brain entry point.
- The workspace stores its business payload as a per-user retail_workspace record in the existing JSONB records table. It is not yet a normalized relational retail schema.
- Product deletion includes safeguards against deleting products with sales/order or stock-movement history.
- Stock movement history now records opening stock, POS sales, order reservations, cancelled-order returns and restocks in the workspace payload. It starts with the feature rollout; earlier stock changes are not reconstructed.
- Delivery orders distinguish unpaid, partial and paid balances. Unpaid deliveries create customer dues rather than collected income; a payment record reduces the due only after human approval. The flow records bookkeeping and does not transfer funds.
- The main dashboard uses the user's existing Orders and Ledger records for its business metrics.
- Shared staff roles, multi-branch inventory, normalized purchasing, formal double-entry accounting, refunds, and real payment transfers are not complete.

### Release 2 — Business intelligence (partially implemented)
- Dashboard metrics are grounded in the user's existing records.
- The Retail Business Brain endpoint reads only the authenticated user's selected retail_workspace record and computes sales, balances, dues, low-stock counts, received-purchase totals and approved bookkeeping totals server-side across the full stored arrays. Purchase value means stock received; supplier payment state is not tracked.
- Gemini receives bounded product, order, movement and bookkeeping samples for context; it is instructed not to total samples or treat bookkeeping entries as confirmed transfers. Customer names and phone numbers are omitted.
- Date-period sales use order creation dates because the current workspace does not store delivery timestamps. Interactive answers still need end-to-end verification with a signed-in test account.

### Release 3 — Controlled actions (partial)
- POS, order, inventory and moderation actions have explicit user confirmation points.
- Order payment records wait for human approval before changing the saved payment balance; approval does not send funds.
- A complete centralized approval inbox, role-aware approval policy and comprehensive audit history are not yet implemented.

### Release 4 — Integrations and expansion (partial)
- Facebook Page Moderator code is present in main, including Page connection, webhook events, AI reply drafts and approval-based actions.
- Messenger auto-replies send only routine FAQ/AI responses; sensitive-topic detection also covers common Romanized Bangla phrases and fails closed to the stored manual-review status. Generated replies are currently English-only.
- Live Meta end-to-end operation, permissions, App Review and a real Page test remain to be verified.
- A general plugin registry, plugin lifecycle, user-level enable/disable settings and permission scopes are not implemented.
- WhatsApp, courier, payment-provider and supplier integrations remain future work.

## 8. Read-only audit of the current project (2026-11-09)

### Repository and deployment
- Repository: jitu2323/jitu-ai-app; default branch: main.
- Stack: Next.js 16.4.3 App Router, React 19, TypeScript, Tailwind CSS 4 and PWA.
- Production domain: https://jituai.host (verified on the Vercel project).
- PR #43 (dashboard workspace redesign) is merged to main. Its production deployment reached Vercel READY and includes the jituai.host alias.
- PR #42 (login business-intelligence visual) is merged and deployed.
- PR #37 restored the two missing SQL migration source files using the exact SQL recorded in the linked Supabase migration history. It did not apply any SQL or change production schema/data.

### Existing app routes and capabilities
Present in main:
- AI chat, Post Studio, customer reply assistant, writing/translation, camera/vision tools and scanner/phone utilities.
- Ledger, Orders, Shop profile and the Retail workspace at /retail.
- Retail workspace: POS, product/inventory management, customers, orders, basic accounts and Business Brain entry point.
- Retail improvements merged in PR #47 (order payment accounting), #48 (workspace-local stock movement log) and #49 (server-computed Business Brain summaries). Each merged commit's Vercel production status succeeded; no Supabase schema/data change was made.
- Facebook integration setup at /integrations and Page Moderator inbox at /moderator.
- Email/password login and signup, password reset flow, OAuth start/session routes and OAuth callback.
- PWA shell, light/dark theme and responsive dashboard.

Still incomplete:
- Organization/business/branch membership and role-based access.
- General plugin registry and plugin settings/permission management.
- Full historical Messenger inbox and fully reviewed Meta production permissions.
- Normalized relational inventory, purchasing, sales, payment and accounting domains. The new stock movement log still lives in the JSONB workspace record and is not an immutable relational audit ledger.
- Centralized approval center and comprehensive audit log.
- Employee/HR and multi-branch administration.

### Current AI and business-data architecture
- Gemini calls run server-side.
- The dashboard derives metrics from the signed-in user's existing Orders and Ledger records.
- The Retail Business Brain route retrieves the selected user's retail_workspace record, computes full-array summary totals server-side, and sends only bounded samples for context; it is not an unrestricted database or SQL agent.
- Retail workspace data is currently persisted as JSON in the generic records table, not in a full normalized retail schema.
- Continue to require human approval for customer-facing, financial, destructive and other sensitive actions.

### Current authentication observations
- Main contains email/password signup/login, server-verified session handling, logout, password reset request and password update routes.
- Google and GitHub OAuth are enabled in the login UI.
- The production Google OAuth start endpoint returned a redirect to the Supabase Auth authorize endpoint. This verifies the redirect route only, not a successful provider callback or complete sign-in.
- The production Facebook OAuth start endpoint also returned a Supabase authorize redirect, but the Facebook account-login button remains disabled in the UI and the provider's live Supabase/Meta configuration has not been verified.
- Facebook Page connection is a separate integration from Facebook account login.
- Do not mark authentication fully verified until email confirmation, password recovery, Google login, and any enabled social providers have been tested end to end with a test account.

### Current Facebook Page Moderator observations
- Main contains the Facebook OAuth/Page selection, token encryption, webhook ingestion, inbox, AI draft and approval-based action routes.
- Vercel Production has entries for the Meta app ID, OAuth callback, canonical app URL, encryption key, webhook verification token and Meta secret. Secret values are intentionally not exposed during this audit; their validity and Meta-side configuration are not proven by the presence of environment-variable entries.
- The configured production callback is https://jituai.host/api/facebook/callback; the webhook endpoint is https://jituai.host/api/facebook/webhook.
- Supabase currently reports zero rows in facebook_connections and facebook_events; no successful Page connection or live event test has been confirmed.
- Drafts are not auto-sent. Replies, hide and delete actions require human approval; delete requires confirmation.
- The inbox contains webhook events and is not a complete historical Messenger inbox.

### Current Supabase state and security observations
- Project: JITU-AI; ref: fdvjbyrjftwzoxqnzpcx; status: ACTIVE_HEALTHY.
- Public tables: records, facebook_connections, facebook_events. RLS is enabled on all three.
- records has 5 rows; 2 have NULL user_id. Do not infer ownership or assign these legacy rows without the owner's explicit confirmation.
- Production migration history contains five entries. All five now have source files in the repository after PR #37. The two records migrations are already applied; never manually replay them.
- Facebook tables have RLS enabled with no browser policies. This matches the current server-only access design, where server routes use the server-side Supabase key and must enforce authenticated app-user and Page ownership filters.
- Supabase Security Advisor reports leaked-password protection disabled. The application has its own compromised-password checks in signup and password-update routes, but the built-in Supabase Auth setting should still be reviewed.
- Performance Advisor currently reports several unused indexes. With very low row counts and no confirmed Facebook traffic, do not remove indexes based only on this early signal.

### Open architecture proposals
- PR #30 documents the multi-business foundation.
- PR #31 contains a proposal-only organization/business/branch schema and migration-history audit.
- These remain drafts. No organization/business/branch schema has been applied.
- PR #37 resolved the two missing migration source files noted by the older PR #31 audit. The remaining blocker is safe migration replay/testing and a reviewed rollout plan; the project's current Free plan does not provide the disposable Supabase Branching environment expected by the proposal.
- Do not merge or apply the multi-business schema proposal until it has been tested in an isolated PostgreSQL environment and the production migration/rollback plan is reviewed.

## 9. Immediate engineering priorities

1. Complete end-to-end authentication tests with a dedicated test account: email confirmation, password recovery, Google OAuth, and session refresh/logout.
2. Verify Supabase Facebook Auth provider configuration before enabling Facebook account login in the UI.
3. Complete the Meta Page Moderator production test with a test Page, webhook verification, Page selection, event receipt, AI draft and each approval-based action.
4. Build a real plugin registry only after defining plugin identity, per-user settings, permission scopes, server-side enforcement and audit behavior. Do not ship decorative enable/disable toggles.
5. Continue the multi-business foundation only after testing the proposal against the restored migration history in an isolated PostgreSQL environment.
6. Decide the safe treatment of the two legacy records rows with NULL user_id; preserve them until ownership is explicitly confirmed.
7. The product → stock movement → sale → payment bookkeeping slice now exists inside JSONB. Normalize it only after validating the proposed schema and rollback plan in isolated PostgreSQL; keep production data and migration history untouched.
8. Pure Business Brain metrics now have automated synthetic tests for Dhaka-time sales, approval-aware bookkeeping, order balances, customer dues and malformed record shapes. Still verify authenticated API retrieval and Gemini responses with a dedicated signed-in end-to-end account before expanding question coverage or enabling actions.

## 10. Non-negotiable change controls

- Work on feature branches and open pull requests for review.
- Do not merge a pull request or deploy to production without explicit approval.
- Do not change production environment variables, Meta credentials, Supabase schema/data or billing settings without explicit approval.
- Do not replay migrations that are already recorded as applied.
- Do not infer ownership of legacy NULL-user records.
- Never log access tokens, customer private data or API keys.
- Verify every feature with tests and a read-back check.
