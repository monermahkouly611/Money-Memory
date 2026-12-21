---
description: Testing standards - light before develop, full from develop to production, including e2e
alwaysApply: true
---
# Testing standards

## Light tests (every branch before develop)
Lint, format, typecheck, unit tests, fast integration, secret scan, dependency audit, build. Target time: up to ~10 minutes.

## Full tests (develop -> staging -> main)
Must include **e2e** and **all** types of tests, functional and non-functional:

### Functional
- Unit, Integration, API/Contract (OpenAPI / Pact), Component
- **E2E**: Playwright for web, Detox/Maestro for the Expo app - on the main user scenarios
- Regression, Smoke, Sanity, UAT/Acceptance (on staging)
- DB tests: migrations forward and back, constraints, indexes
- External integration tests (Meta/WhatsApp, payments, LLM) against controlled sandboxes/mocks

### Non-functional
- **Performance:** Load, Stress, Spike, Soak (k6/Artillery), Lighthouse + Core Web Vitals
- **Security:** SAST (CodeQL/Semgrep), DAST (OWASP ZAP), SCA (dependency scan), secret scanning, container scan (Trivy), authz/IDOR tests
- **Accessibility:** axe-core, WCAG 2.2 AA
- **Compatibility:** browsers, devices, iOS/Android versions, RTL/LTR
- **Usability and i18n/l10n**
- **Reliability and recovery:** basic chaos, failover, backup/restore drill, rollback test
- **Regulatory compliance:** privacy and consent tests
- **Observability:** confirm that logs, metrics and alerts work

## Rules
- Coverage: at least 80% on business logic (lines and branches), 100% on money/security logic. No lowering coverage in a PR.
- Deterministic tests; a flaky test - fix it or quarantine it with an issue, don't ignore it.
- Every bug found first gets a failing test (regression test), then the fix.
- Test pyramid: many unit, fewer integration, a few focused e2e.
- Synthetic test data only. No production data in test environments.
- On staging, a full run on production-like data and infrastructure runs before every promotion to main.
- The report (results, coverage, performance) is saved as a run artifact and linked to the PR.
