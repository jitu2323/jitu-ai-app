# Contributing to JITU AI

Thanks for considering a contribution. JITU AI is developed by TaskMint Lab JB as a Bangla-and-English assistant for small-business productivity.

## Before you start

1. Check existing issues and pull requests for related work.
2. For a large feature or architectural change, open an issue first so the scope can be discussed.
3. Keep pull requests focused. Explain the problem, the solution, and any user-visible changes.
4. Do not include private business data, credentials, access tokens, or screenshots containing personal information.

## Local development

Use Node.js 22 (the repository's CI version) and npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Fill only the environment variables required for the feature you are working on. See the comments in `.env.example`. Never commit `.env.local`.

## Checks

Run the same core checks used by the repository's GitHub Actions workflow:

```bash
npm run test:business-brain
npm run lint
npm run build
```

A pull request should include the output or status of these checks. Add or update focused tests when changing business logic, API validation, authentication, data access, rate limits, or security-sensitive behavior.

## Pull request expectations

- Describe the reason for the change and the approach taken.
- Link related issues.
- Include steps to reproduce and verify bug fixes.
- Add screenshots for meaningful UI changes, without exposing private data.
- Document new environment variables and update `.env.example` with blank placeholders only.
- Update relevant documentation and Supabase migrations when applicable.
- Do not claim that an integration works unless it has been tested with the required provider configuration.

## Scope and project status

The existing application code is the source of truth for current functionality. Planned features, third-party integrations, and roadmap ideas must not be presented as complete unless they are implemented and verified.
