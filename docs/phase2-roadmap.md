# Phase 2 Upgrade Roadmap

## Authentication & Security
- Replace in-memory sessions with Redis-backed sessions or JWT + refresh flow.
- Add enterprise SSO (OAuth/OIDC: Google Workspace/Azure AD/Okta).
- Add MFA for admin/dev roles.
- Add audit trail for login, task changes, and report access.

## Data Layer
- Migrate JSON store to PostgreSQL.
- Add migration toolchain and schema versioning.
- Introduce soft-deletes + revision history on tasks and milestones.

## Backend Evolution
- Split server into API + static web tier.
- Add service layer for tracks/tasks/reports.
- Add caching and rate-limiting.
- Add `/health`, `/metrics` endpoints for operations.

## Frontend Evolution
- Move to React/Vue with componentized design system.
- Add route-level pages for each track and work product library.
- Add richer visualization: timeline, velocity chart, model workflow telemetry.

## DevOps
- CI/CD pipeline for test, lint, security scanning.
- Staging and production environments.
- Automated backup and restore testing.

## Governance
- Role model expansion: Program Lead, Research Analyst, QA.
- Data retention policy and model report classification levels.
