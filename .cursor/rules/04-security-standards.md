---
description: Security standards - OWASP, secrets, dependencies, vulnerability scanning
alwaysApply: true
---
# Security

## Code
- OWASP Top 10 and ASVS level 2 as the baseline. Validation at every boundary (input/output) with a schema (zod/pydantic).
- Authentication: a known provider (Auth.js / Clerk / Supabase Auth / Firebase Auth) - no home-made crypto. Argon2id/bcrypt for passwords, MFA for admin.
- Server-side authorization on every endpoint (RBAC/ABAC), resource ownership checks (IDOR prevention).
- Parameterized queries/ORM only. Protection from XSS, CSRF, SSRF, clickjacking. Rate limiting and brute-force protection.
- Security headers: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy. CORS limited to known domains.
- Encryption: TLS everywhere, encryption at rest for sensitive data, managed keys.

## Secrets
- Only in env vars / Render environment variables / GitHub Secrets. `.env` in `.gitignore`, `.env.example` with no real values.
- Secret scanning (gitleaks) in pre-commit and CI. A leaked secret = immediate rotation.

## Dependencies and supply chain
- **Before choosing a version of any package, framework, runtime or image - a scan is required** to confirm there are no known vulnerabilities (CVE): `npm audit`/`pnpm audit`, `osv-scanner`, GitHub Dependabot, Snyk/Trivy.
- Check a new package's reputation before installing (typosquatting, maintenance, author) - see the `dependency-vulnerability-scan` skill.
- Locked versions (lockfile), automatic security updates (Dependabot/Renovate) with PRs and tests.
- No EOL versions of Node, Python, PostgreSQL, Next.js.
- Generate an SBOM (CycloneDX) on every release.
- An unfixed Critical/High = blocks merging. An exception only with documented approval and a target date.

## Infrastructure
- Least privilege for every service, token and DB user. Fully separated environments.
- Automatic Postgres backups + periodic restore checks. An audit log for admin actions.
- Incident and breach response procedure: see the `incident-response` skill.
