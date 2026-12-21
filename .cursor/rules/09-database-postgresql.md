---
description: PostgreSQL - schema, migrations, backups and performance
globs: ["**/migrations/**", "**/*.sql", "prisma/**", "drizzle/**"]
alwaysApply: false
---
# PostgreSQL

- Versioned migrations in code only (Prisma Migrate/Drizzle Kit/Alembic). No manual schema changes in environments.
- Changes by **expand/contract**: add, migrate, and only then remove. Every migration is backward-compatible with the previous version, for rollback.
- DB-level constraints: PK, FK, UNIQUE, NOT NULL, CHECK. Exact types (timestamptz, numeric for money - never float).
- Indexes by real queries (EXPLAIN ANALYZE). Check for N+1. Connection pooling (PgBouncer/the ORM's pool).
- Soft delete and an audit trail where needed. Deleting user data per the privacy policy.
- A separate DB per environment. No production data in develop/staging; if needed - anonymize.
- Automatic daily backups + PITR where possible, and a periodic restore drill. RPO/RTO defined.
- Least privilege: an app user separate from the migrations user. SSL required.
- Seed data for development only, synthetic.
