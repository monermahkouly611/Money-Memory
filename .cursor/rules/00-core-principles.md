---
description: Core principles for every project - always on
alwaysApply: true
---
# Core principles

The rules here apply to **every** project and to every aspect of the work: development, security, testing, infrastructure, privacy, marketing, business and documentation.

## Order of priority
1. Security and user privacy
2. Production stability (main must work without bugs)
3. Functional correctness
4. Maintainability and readability
5. Development speed

## Agent behaviour rules
- Before writing code: read the existing code, `docs/` and the relevant rules. Don't guess.
- One small, focused change at a time. Don't do a refactor that wasn't asked for.
- Every behaviour change comes with tests in the same PR.
- Never skip tests, hooks or CI (`--no-verify`, `skip`, `@ts-ignore` without explanation) to "get through".
- Never write secrets, keys, tokens or real user data in code, logs, commits or chat.
- Destructive or irreversible actions (deleting a branch, force push, a destructive migration, deleting data) - stop and get explicit approval.
- If the brief contradicts a rule, or is missing information that changes the architecture - ask the user instead of assuming.
- At the end of a task: report what changed, which tests ran and the result, and what is still open.

## Standards the projects align with
OWASP Top 10 / ASVS, 12-Factor App, Semantic Versioning, Conventional Commits, WCAG 2.2 AA, Core Web Vitals, ISO/IEC 25010 (software quality), DORA metrics, GDPR + the Israeli Privacy Protection Law (including Amendment 13).

## Language
- Communication with the user: Hebrew.
- Code, variable names, commits, PRs, branch names: English.
- UI: by target market (default: Hebrew with full RTL + i18n ready for more languages).
