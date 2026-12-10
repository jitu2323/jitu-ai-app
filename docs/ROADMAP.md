# Product Roadmap

This roadmap is a planning document, not a claim that listed work is already implemented. Priorities may change as the project is tested with real small-business users.

## Current foundation

- Next.js App Router, TypeScript, and Tailwind CSS.
- Bangla-and-English small-business assistant direction.
- Shared server-side provider and business-logic modules.
- Node.js tests for selected domain logic and integrations.
- CI, Dependabot, CodeQL, and OpenSSF Scorecard automation.

## Priority 1 — Reliability and safety

- Expand automated tests around authentication, authorization, rate limiting, and user-data isolation.
- Verify every API route has consistent input validation and safe error handling.
- Test token encryption, rotation, and failure behavior.
- Add end-to-end smoke tests for the highest-value user journeys.
- Document deployment and recovery procedures.

## Priority 2 — Small-business workflows

- Validate the ledger, order, customer-due, and inventory workflows with real shop owners.
- Improve Bangla language quality and accessibility.
- Make data export, backup, and account deletion behavior explicit.
- Keep AI-generated content as drafts unless the user explicitly confirms an external action.

## Priority 3 — Integrations

- Verify Meta/Facebook setup, permission scope, token refresh, webhook verification, and account isolation.
- Verify Gemini text, voice, and vision flows under provider limits and failure conditions.
- Document required provider configuration and known limitations.

## Priority 4 — Open-source collaboration

- Break roadmap items into small, independently reviewable issues.
- Label verified newcomer-friendly work as `good first issue`.
- Review external contributions promptly and explain acceptance criteria.
- Publish release notes only for changes that are actually shipped.

## Definition of done

A feature is done only when implementation, relevant tests, security review, documentation, and required provider verification are complete. Roadmap status must not be used as evidence of production readiness.
