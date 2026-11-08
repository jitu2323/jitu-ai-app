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

### Release 0 — Foundation
- Complete authentication and session verification.
- Add organization/business/branch model.
- Add membership and role checks.
- Resolve existing data ownership and migration history.
- Create business setup and active-business selection.

### Release 1 — Daily retail operations
- Product catalogue
- Inventory and stock movements
- POS / sales and line items
- Payments and receipts
- Customer records
- Orders and status tracking
- Basic expenses and customer dues

### Release 2 — Business intelligence
- Dashboard with server-calculated metrics
- Sales and profit reports
- Stock alerts and reorder suggestions
- Customer and product performance
- Business Brain with grounded read-only tools

### Release 3 — Controlled actions
- Approval inbox
- AI-created drafts and action proposals
- Permission-checked execution
- Audit history

### Release 4 — Integrations and expansion
- Plugin registry and permission model
- Facebook and WhatsApp channels
- Courier and payment integrations
- Supplier, employee and multi-branch features
- Industry packs

## 8. Read-only audit of the current project (2026-11-08)

### Repository and deployment
- Repository: jitu2323/jitu-ai-app
- Default branch: main
- Stack: Next.js 16.4.3 App Router, React 19, TypeScript, Tailwind CSS 4, PWA.
- Existing deployment uses Vercel; production domain is jituai.host.
- PR #25 is open and unmerged. It contains voice playback, Banglish normalization and Gemini fallback improvements.
- PR #25 reported Vercel and Netlify preview status checks as successful; browser-level preview verification remains separate.
- No production deployment, branch merge or environment change was performed during this audit.

### Existing app routes and capabilities
Present in main:
- AI chat
- Post Studio
- Customer Reply Assistant
- Writing / translation
- Camera / vision tools
- Ledger
- Orders
- Shop profile
- Facebook integrations and moderator routes
- Login, signup, password reset and OAuth callback
- PWA shell

Not present as complete business modules:
- POS / sales
- Product catalogue UI
- Inventory management
- Customer CRM
- Supplier purchasing
- Formal accounting and financial statements
- Employee / HR
- Business analytics dashboard
- Automation engine
- General plugin registry

The existing Ledger is a simple credit/payment/expense list. Orders are basic records with free-text item descriptions and statuses. These are useful starting points, not a complete POS or accounting system.

### Current AI architecture
- Chat requests use a generic small-business system prompt.
- The chat endpoint does not retrieve the user's ledger, orders, products or shop records as Business Brain context.
- The chat endpoint has no validated business-action tool layer or approval workflow.
- Chat messages are held in client component state; persistent conversation storage was not found in the inspected path.
- Gemini calls are server-side and use a primary/fallback model helper.

### Current persistence and tenancy
- Supabase project is active.
- Current public tables: records, facebook_connections, facebook_events.
- records uses a generic JSONB data column and kind values including ledger, orders, shop and products.
- records has RLS enabled and authenticated-user policies for SELECT, INSERT, UPDATE and DELETE.
- Existing records table has 3 rows; 2 legacy rows have NULL user_id (one orders row and one shop row). Do not automatically assign these rows to an account without confirming ownership.
- There is no organizations/businesses/branches/memberships schema yet.
- Facebook tables have RLS enabled and no client policies. Current server routes use the server-side Supabase key and explicitly filter Facebook records by app_user_id/page ownership. Keep these tables server-only unless a deliberate RLS policy design is introduced.

### Authentication observations
- Main contains email/password signup and login, session cookie handling, password reset routes and an OAuth callback.
- OAuth UI currently marks Google and GitHub as enabled; Facebook account sign-in is disabled in the UI.
- Code support does not prove that every provider's Supabase dashboard configuration and live end-to-end flow have been tested.
- Preview currently needs its own correct Supabase environment configuration; never copy production secrets into preview without explicit authorization.

### Database and security audit observations
- Supabase migration history contains five entries.
- The repository currently contains only three SQL migration files under supabase/migrations.
- Two migration-history entries are absent from the repository:
  - secure_records_per_user_access
  - restore_records_primary_key_and_clean_index
- Reconcile this migration-history drift before adding new production schema migrations.
- Supabase security advisor reports leaked-password protection disabled. The application has a separate compromised-password check, but the built-in Supabase setting should be reviewed.
- Advisor reports RLS enabled with no policies on the two Facebook tables. This is currently consistent with the documented server-only access model; verify server-side ownership filters remain mandatory.

## 9. Immediate engineering priorities

1. Reconcile database migration history with version-controlled SQL files.
2. Verify authentication and preview environment configuration without exposing or copying secrets.
3. Decide and document the safe treatment of the two legacy records with NULL user_id.
4. Design the organization/business/branch and membership model.
5. Implement business setup and active-business context.
6. Replace generic JSON-only storage for new financial and inventory workflows with normalized, relational records.
7. Build the first end-to-end retail slice: product → stock → sale → payment → customer/order → report.
8. Add Business Brain read-only tools only after business scoping and data integrity are in place.

## 10. Non-negotiable change controls

- Work on feature branches.
- Do not merge PRs without explicit approval.
- Do not deploy to production without explicit approval.
- Do not change production environment variables or billing settings without explicit approval.
- Do not run migrations against production until SQL is reviewed and a backup/rollback plan is understood.
- Never log access tokens, customer private data or API keys.
- Verify every feature with tests and a read-back check.
