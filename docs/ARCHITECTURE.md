# Architecture Overview

This document describes the repository structure at a high level. It is intentionally conservative: implementation details should be confirmed in source code before being treated as an API or deployment guarantee.

## Runtime

- Next.js App Router provides the web application and server route handlers.
- TypeScript is used for application and server-side logic.
- Tailwind CSS is used for styling.
- Node.js 22 and npm are the supported local-development baseline.

## Main source areas

| Path | Responsibility |
| --- | --- |
| `app/` | App Router pages, layouts, and HTTP route handlers |
| `components/` | Reusable UI components |
| `lib/` | Shared domain logic, provider clients, authentication helpers, and data utilities |
| `tests/` | Node.js test-runner tests for selected domain and integration logic |
| `docs/` | Setup, release, architecture, and roadmap documentation |
| `.github/workflows/` | CI, CodeQL, and OpenSSF Scorecard automation |

## External services

The application can be configured to use Supabase, Google Gemini, and Meta/Facebook integrations. Availability depends on valid provider-side configuration, credentials, callback URLs, permissions, and deployment settings. A configured environment variable alone does not prove that a provider integration is operational.

See [.env.example](../.env.example) and the [Meta setup guide](facebook-self-service-setup.md).

## Security boundaries

- Privileged provider credentials must remain server-side.
- Never expose service-role keys or secrets through `NEXT_PUBLIC_*` variables.
- Integration tokens should be protected using the configured application encryption key.
- API routes that read or mutate user data must preserve authentication, authorization, validation, and rate-limit checks.
- Security reports must use the private process in [SECURITY.md](../SECURITY.md).

## Verification

Before proposing a release, run:

```bash
npm ci
npm test
npm run lint
npm run build
```

GitHub Actions runs these checks on pull requests to `main` and pushes to `main`. Provider-dependent flows still require separate testing against their real provider configuration.
