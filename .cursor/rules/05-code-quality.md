---
description: Code quality, architecture, TypeScript, lint and style
alwaysApply: true
---
# Code quality

- TypeScript in `strict` mode in every JS project. No `any` without an explanation. Python: type hints + mypy/pyright + ruff.
- ESLint + Prettier (or Biome); Python: ruff + black. All run in pre-commit and CI.
- Small functions with one responsibility; clear names; no dead or commented-out code.
- Layer separation: presentation / application / domain / infrastructure. No business logic in UI components or route handlers.
- Explicit error handling: no swallowed errors; known vs. unexpected errors; messages to the user don't reveal internal details.
- Configuration per 12-Factor: everything in env, validated at startup (fail fast).
- Structured logging (JSON) with a correlation id; no PII or secrets in logs.
- Idempotency for external write actions and webhooks. Retries with backoff.
- API: versioning, up-to-date OpenAPI, a uniform error format, pagination.
- Feature flags for risky changes. Small, reversible migrations.
- No copy-paste of code that wasn't understood. Dependency licenses are checked (no unapproved GPL/AGPL in commercial code).
- Definition of Done: code, tests, documentation, security, accessibility, observability, and green CI.
