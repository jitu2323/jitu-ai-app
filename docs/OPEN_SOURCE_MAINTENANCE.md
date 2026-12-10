# Open-source Maintenance Guide

## Maintainer routine

### Every contribution
- Check scope, tests, documentation, and privacy impact.
- Review changes to authentication, authorization, encryption, data access, and external integrations carefully.
- Do not merge a dependency update solely because Dependabot opened it; run the complete CI suite and review upstream breaking changes.

### Weekly
- Review Dependabot alerts and pull requests.
- Review failed CI, CodeQL, and Scorecard runs.
- Triage new issues and label only work that is sufficiently scoped.
- Check that no secrets or customer data were added to commits, issues, or screenshots.

### Before a release
- Run `npm ci`, `npm test`, `npm run lint`, and `npm run build`.
- Verify the deployment and provider-dependent features with non-production test accounts.
- Review migrations and rollback steps.
- Update release notes and document known limitations.

## Contributor workflow

1. Open or select an issue with a clear problem statement.
2. Discuss substantial architectural changes before implementation.
3. Submit a focused pull request with tests and verification notes.
4. Resolve review feedback and wait for required checks.
5. Merge only after a maintainer review.

## Trust and transparency

- Do not manufacture stars, downloads, users, contributors, dependencies, or contribution history.
- Do not describe planned work as shipped.
- Do not publish private customer information or credentials.
- Disclose limitations and provider requirements in user-facing documentation.

## Project health signals

Track real evidence over time: external contributors, merged external contributions, repeat users, releases, dependency adoption, test coverage, security findings, and issue response quality. These are project-health measures, not guaranteed eligibility for any external programme.
