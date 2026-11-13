# JITU AI visual and interaction QA

## Verified states

- Dashboard at 1440 × 900, English, light theme.
- Dashboard at 390 × 844, Bangla, light theme.
- Inventory at 390 × 844, Bangla; built-in category and status labels are translated.
- Desktop light/dark theme toggle and English/Bangla language toggle.
- Responsive dashboard summary uses four columns on desktop and two on small screens.

## Known limitations

- Inventory data table keeps its columns and can be horizontally scrolled on mobile.
- Checkout, order approval, and real offline-to-online sync were not exercised against a signed-in account.
- Gmail OAuth cannot complete until Google is enabled in Supabase Auth with matching Google OAuth client credentials and callback URLs.
- Third-party integrations remain previews until each provider's credentials and account authorization are configured.

## Build verification

- Business Brain metrics: 3 tests passed.
- ESLint: no errors; one existing `window.location.assign()` warning remains in `app/oauth-buttons.tsx`.
- Next.js optimized production build: passed; 52 application routes generated.
