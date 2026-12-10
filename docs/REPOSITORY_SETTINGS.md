# Recommended GitHub Repository Settings

These settings are maintainer actions in GitHub's web interface. The repository API connection used for this maintenance pass can inspect settings but cannot apply branch-protection changes.

## Protect the main branch

In **Settings → Branches → Add branch protection rule** (or the repository rulesets page):

- Target branch: `main`.
- Require a pull request before merging.
- Require at least one approval when an independent maintainer is available. Until then, the owner should review their own changes carefully rather than treating self-approval as independent review.
- Require status checks before merging and select **Tests, lint, and production build** after the updated CI workflow has completed at least once.
- Require conversation resolution.
- Require branches to be up to date before merging, if the maintenance burden is acceptable.
- Block force pushes and branch deletion.
- Do not require signed commits unless the maintainer has configured signing locally.

## Security settings

In **Settings → Code security and analysis**:

- Keep Dependabot alerts enabled.
- Keep Dependabot security updates enabled.
- Enable secret scanning and push protection where available.
- Enable private vulnerability reporting.
- Review CodeQL findings and OpenSSF Scorecard results; investigate findings rather than suppressing them to improve a score.

## Public project profile

- Add a concise repository description and relevant topics.
- Keep the README project status accurate.
- Link the roadmap and contributor documentation.
- Publish releases only after the full CI suite and deployment smoke checks pass.
- Keep Discussions for questions and community proposals; use Issues for actionable defects and work.

## Important

Do not enable automatic merging for major dependency updates. Review breaking changes, run the complete CI suite, and verify deployment behavior before merging.
