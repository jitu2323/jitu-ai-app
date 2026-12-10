# JITU AI

**JITU AI** is a Bangla-and-English AI assistant web application for small-business productivity.

**A product by TaskMint Lab JB** — an AI-powered technology company building software, SaaS products, intelligent automation and digital solutions.

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/jitu2323/jitu-ai-app/badge)](https://scorecard.dev/viewer/?uri=github.com/jitu2323/jitu-ai-app)

## Project status

This is an actively developed open-source application. The repository contains implemented application code as well as planned work. A feature or integration is only considered available when it is present in the code and has been verified with the required configuration.

## Project documentation

- [Architecture overview](docs/ARCHITECTURE.md)
- [Product roadmap](docs/ROADMAP.md)
- [Open-source maintenance](docs/OPEN_SOURCE_MAINTENANCE.md)
- [Facebook / Meta self-service setup](docs/facebook-self-service-setup.md)
- [Retail workspace release notes](docs/retail-workspace-release.md)
- [Universal Business OS architecture notes](docs/universal-business-os-architecture.md)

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
npm test
npm run test:business-brain
npm run lint
npm run build
npm start
```

GitHub Actions runs the complete test suite, ESLint and a production build for pull requests to `main` and pushes to `main`. CodeQL and OpenSSF Scorecard provide additional security and supply-chain analysis. CI-only placeholder values are not production credentials.

## Contributing and security

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.
- Read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community expectations.
- Read [SUPPORT.md](SUPPORT.md) for help and bug reports.
- Read [SECURITY.md](SECURITY.md) to report a vulnerability privately.
- This project is licensed under the [MIT License](LICENSE).

## Brand

- Parent company: **TaskMint Lab JB**
- Tagline: **Build smarter. Work simpler.**
- Product: **JITU AI**
