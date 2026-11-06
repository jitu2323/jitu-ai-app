# JITU AI — self-service Facebook Page connection

## Required Netlify environment variables

- `META_APP_ID`: Meta app ID
- `META_APP_SECRET`: Meta app secret (server-only)
- `META_REDIRECT_URI`: exact callback URL: `https://jitu-ai-2323.netlify.app/api/facebook/callback`
- `META_WEBHOOK_VERIFY_TOKEN`: long random string also entered in Meta Webhooks
- `NEXT_PUBLIC_APP_URL`: `https://jitu-ai-2323.netlify.app`
- Set a dedicated random `APP_ENCRYPTION_KEY` in Netlify (server-only) and keep it stable. It encrypts stored Page tokens; changing it later makes existing tokens unreadable and requires reconnecting Pages. `SITE_PASSWORD` is only a temporary fallback if the dedicated key is absent. Never expose either variable to the browser.

## Database

Run both SQL migrations in order in the JITU AI Supabase SQL Editor:

1. `supabase/migrations/202611010001_facebook_connections.sql`
2. `supabase/migrations/202611010002_facebook_events.sql`

The app stores encrypted Page access tokens. RLS is enabled and there are no browser policies; server routes use the server-side Supabase secret key.

## Meta Developer setup

1. Create/configure a Meta Business app and add Facebook Login / Pages and Messenger products.
2. Add the exact OAuth redirect URI above to the Facebook Login valid OAuth redirect URIs.
3. Configure the Page webhook callback as `https://jitu-ai-2323.netlify.app/api/facebook/webhook`, using the same verify token as `META_WEBHOOK_VERIFY_TOKEN`.
4. Subscribe to Page fields needed for the product, including `messages`, `messaging_postbacks`, and `feed`.
5. Configure and request the required access levels for `pages_show_list`, `pages_read_engagement`, `pages_read_user_content`, `pages_messaging`, `pages_manage_metadata`, and `pages_manage_engagement`. Meta App Review / Business Verification may be required before people outside app roles can connect Pages.

## Current scope

This branch implements Facebook OAuth, managed Page selection, encrypted token storage, Page webhook subscription attempt, signature-verified webhook event ingestion, a per-Facebook-user event inbox, Gemini-powered reply drafts, and approval-based actions to send a Messenger reply, reply to a comment, hide a comment, or delete a comment. Drafts are never sent automatically. Actions are restricted to Pages connected by the current Facebook identity and are still subject to Meta permissions, Page task access, App Review, and API availability. The inbox currently displays webhook events; it is not a full historical Messenger conversation browser.

## Moderation workflow and safety\n\n- Review each incoming event in `/moderator`.\n- Use “Generate AI reply draft” to create an editable Gemini draft.\n- Sending a message or replying to a comment requires a separate approval click.\n- Hiding and deleting comments require separate clicks; delete also requires confirmation.\n- Automatic replies and automatic moderation are not implemented.\n- Message send and comment management may fail until Meta grants the required permission and the connected Page role has the necessary task.\n\n## Important tenancy note

Facebook connections are scoped by the Facebook user ID returned from the OAuth flow and queries are restricted to that user's connected Page IDs. The existing JITU AI app still uses a shared site password for general app access; this is not a full email/password customer-account system. Before offering public multi-tenant SaaS access, replace the shared gate with individual accounts, add account-level authorization for every business data table, and add retention / deletion controls.
