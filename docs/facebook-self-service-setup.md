# JITU AI — Facebook Page Moderator setup

## Production endpoints

Use the custom production domain for Meta configuration:

- App origin: `https://jituai.host`
- OAuth callback: `https://jituai.host/api/facebook/callback`
- Webhook callback: `https://jituai.host/api/facebook/webhook`
- Integration setup UI: `https://jituai.host/integrations`
- Moderator inbox: `https://jituai.host/moderator`

Do not use the retired Netlify hostname in Meta settings.

## Vercel environment variables

Configure these as server-side Vercel environment variables for Production. Use a separate Meta test app and callback configuration for Preview if Preview testing is needed.

- `META_APP_ID`: Meta app ID.
- `META_APP_SECRET`: Meta app secret; server-only.
- `META_LOGIN_CONFIG_ID`: Configuration ID for the Meta **JITU AI Page Moderator** Facebook Login for Business configuration. This is an app configuration identifier, not a secret; keep it server-side with the other Meta settings.
- `META_REDIRECT_URI`: `https://jituai.host/api/facebook/callback`.
- `META_WEBHOOK_VERIFY_TOKEN`: a long random value that exactly matches the token entered in Meta Webhooks.
- `NEXT_PUBLIC_APP_URL`: `https://jituai.host`.
- `APP_ENCRYPTION_KEY`: stable, high-entropy encryption key used to encrypt stored Page access tokens. Keep it unchanged; rotating it without re-encrypting stored tokens makes existing connections unreadable.
- `GEMINI_API_KEY`: server-side Gemini key used to prepare reply drafts and, only when the Page owner enables AI reply mode, generate grounded Messenger replies.
- `GEMINI_MODEL`: optional supported Gemini model override.
- `OPENAI_API_KEY`: optional server-side OpenAI key for the Messenger AI provider selector. The default model is `gpt-6-luna`; override with `OPENAI_MESSENGER_MODEL`.
- `ANTHROPIC_API_KEY`: optional server-side Anthropic key for the Messenger AI provider selector. The default model is `claude-haiku-5-5`; override with `ANTHROPIC_MESSENGER_MODEL`.

The app also requires its existing Supabase server configuration (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`) and the publishable/anon key used by Supabase Auth. Never expose the Supabase secret key, Meta App Secret, Gemini, OpenAI, or Anthropic API keys, webhook token, or encryption key in client-side code or a `NEXT_PUBLIC_` variable.

Do not paste secrets into GitHub, source files, or chat.

## Meta Developer configuration

1. Open the Meta app **JITU AI Moderator**.
2. Add/configure the Facebook Login for Business configuration used by the moderator. The login URL sends its `config_id`; Page permissions are defined by that configuration rather than a manually supplied `scope` list.
3. Add this exact valid OAuth redirect URI: `https://jituai.host/api/facebook/callback`.
4. Configure the Page webhook callback: `https://jituai.host/api/facebook/webhook`.
5. Enter the same `META_WEBHOOK_VERIFY_TOKEN` value in Meta Webhooks.
6. Subscribe to the Page fields required by the app, including `messages`, `messaging_postbacks`, and `feed`.
7. The `JITU AI Page Moderator` configuration requests `pages_show_list`, `pages_read_engagement`, `pages_read_user_content`, `pages_messaging`, `pages_manage_metadata`, and `pages_manage_engagement`. Standard access is limited to app roles; request Advanced Access through App Review before serving other businesses.
8. Complete Meta App Review and Business Verification where Meta requires them before allowing users outside the app's roles to connect Pages.

Meta may change permission names, access levels, review requirements, or API behavior. Verify the current requirements in the Meta dashboard before release.

## Database status

The production Supabase project already has these tables and RLS enabled:

- `public.facebook_connections`
- `public.facebook_events`

Their migrations are already recorded in the production migration history. Do not rerun the initial migrations or create duplicate tables.

Optional FAQ auto-replies also require the new `public.facebook_auto_reply_records` table created by `supabase/migrations/20261114180000_facebook_auto_reply_storage.sql`. Apply this new migration once before deploying the feature. It has its own composite primary key for settings upserts and webhook deduplication; do not replace it with the legacy general-purpose `records` table.

These integration tables intentionally have no browser-facing RLS policies: the app accesses them through server routes using the server-side Supabase secret key. Keep the secret key server-only and preserve the server-side ownership checks.

## User login versus Page connection

These are separate flows:

- **JITU AI account login** authenticates the person with their own JITU AI account.
- **Facebook Page connection** lets that signed-in user authorize a Page for the Moderator.

Connecting a Page does not sign the person into JITU AI. The server associates a Page connection with the authenticated JITU AI account and the Facebook identity that authorized it.

## Current moderator capabilities

- Facebook OAuth and managed Page selection.
- Encrypted Page access-token storage.
- Page webhook subscription attempt and signature-verified webhook event ingestion.
- Event inbox based on received webhook events.
- Gemini-powered editable reply drafts.
- Human-approved Messenger replies and comment replies.
- Separate hide and delete actions; delete requires confirmation.
- Optional Messenger auto-replies, off by default. A Page owner can choose exact FAQ answers or AI mode and select a configured Gemini, OpenAI GPT, or Anthropic Claude provider. AI mode sends the incoming text and owner-provided business facts/FAQs only to the selected provider, then sends only a routine English reply it judges fully supported by those facts. Sensitive, financial, inventory, order, delivery, return, warranty, complaint, personal-information, uncertain, and attachment messages stay in the manual inbox. Repeated webhook deliveries are deduplicated; the same sender gets at most one auto-reply per five minutes. Comments are never auto-replied to. Keyed deduplication/cooldown records are cleaned up after 30 days on a subsequent Page webhook.

AI-generated drafts are never sent automatically. AI Messenger replies require separate owner opt-in and use only the business facts configured for that Page; no reply is sent when context is missing or the model cannot produce a validated structured answer. FAQ auto-replies also require explicit owner opt-in. No automatic comment moderation is enabled. The inbox is not a complete historical Messenger inbox. Actions remain subject to Meta permissions, Page task access, app review, and API availability.

## Production verification checklist

- [ ] Confirm all required Vercel Production environment variables are present and current.
- [ ] Confirm Meta's OAuth redirect and webhook callback use `jituai.host`.
- [ ] Verify the webhook using Meta's verification request.
- [ ] Sign in to JITU AI, then connect a test Facebook Page from `/integrations`.
- [ ] Confirm a test Page event appears in `/moderator`.
- [ ] Generate a draft and verify it is editable and not sent automatically.
- [ ] Leave FAQ auto-reply disabled until the Page owner has reviewed and saved its exact FAQ triggers and answers; test only with an app-role/test account and only after `pages_messaging` access allows it.
- [ ] Test each approval-based action only on a test Page with the required permissions.
- [ ] Confirm disconnecting the Page removes the user's stored connection.

Do not declare the integration production-ready until the real Meta end-to-end test passes.
