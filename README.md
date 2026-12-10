# JITU AI

**JITU AI** is a Bangla-and-English AI assistant web application for small-business productivity.

**A product by TaskMint Lab JB** — an AI-powered technology company building software, SaaS products, intelligent automation and digital solutions.

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/jitu2323/jitu-ai-app/badge)](https://scorecard.dev/viewer/?uri=github.com/jitu2323/jitu-ai-app)

## Project

This repository contains the JITU AI web application, built with Next.js App Router, TypeScript and Tailwind CSS. The existing application code is the source of truth for what currently works. Roadmap ideas and provider integrations must not be assumed to be production-ready without configuration and verification.

## Requirements

- Node.js 22 (matches the repository's GitHub Actions CI environment)
- npm

## Local development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The environment template contains blank values only. Configure the providers needed for the features you want to run:

| Variable group | Purpose |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY` | Authentication, data access and shared rate limits |
| `GEMINI_API_KEY` | Gemini-powered AI and voice features |
| `META_APP_ID`, `META_APP_SECRET`, `META_LOGIN_CONFIG_ID`, `META_REDIRECT_URI`, `META_WEBHOOK_VERIFY_TOKEN` | Optional Facebook/Meta integration |
| `APP_ENCRYPTION_KEY` | Encrypts integration tokens; must be 32 bytes represented as 64 hexadecimal characters |
| `NEXT_PUBLIC_APP_URL` | Public application origin used for callback URL construction |
| `SITE_PASSWORD` | Optional access gate for a password-protected preview |

`GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, and `GEMINI_TTS_MODEL` are optional model overrides. See [.env.example](.env.example) for the full template and comments.

**Security:** never commit `.env.local` or real credentials. Keep `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `META_APP_SECRET`, and `APP_ENCRYPTION_KEY` server-side. Do not place privileged keys in `NEXT_PUBLIC_*` variables. Generate a private encryption key with `openssl rand -hex 32`; do not reuse the example or a test value in production.

## Available scripts

```bash
npm run dev
npm run build
npm start
npm run lint
npm run test:business-brain
```

GitHub Actions runs the Business Brain test, ESLint and production build on pull requests to `main` and configured pushes. CI-only placeholder values are not production credentials.

## Contributing and security

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.
- Read [SECURITY.md](SECURITY.md) to report a vulnerability privately.
- This project is licensed under the [MIT License](LICENSE).

## Brand

- Parent company: **TaskMint Lab JB**
- Tagline: **Build smarter. Work simpler.**
- Product: **JITU AI**
