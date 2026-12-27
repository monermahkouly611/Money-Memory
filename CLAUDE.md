# Money Memory

Personal finance app for individuals in Israel (18+). Users track spending, income, bills, debts, money owed and subscriptions, and get reminders before payments are due.
**Scope (D60, 27 Dec 2026):** the owner's brief of 27 Dec widened the scope. In scope, one phase at a time: the app, the assistant on the phone and later an AI service, the public website, paid plans, and preparation for companies. `docs/tasks.md` stays the source for order and acceptance. Still out of scope unless asked again: receipt and SMS scanning (pasting one message by hand stays), snooze, bank connections. Still needs the owner's yes each time, besides the approvals listed below: an AI provider and sending it data, a payment provider, opening sales, publishing the website.

## Docs
- `docs/tasks.md`: tasks, order and acceptance criteria. Start here.
- `docs/prd.md`: product requirements (stories S1-S13)
- `docs/db-schema.md`: tables and Prisma draft
- `docs/architecture.md`: parts of the system and what flows between them
- `docs/decisions.md`: decision log (D1...). Source of truth when docs disagree.
- `docs/privacy-data-map.md`: what personal data we hold, where, why, for how long, who processes it. Update it in the same change whenever a field, table, provider or log changes. Policy drafts: `docs/privacy-policy.he.md`, `.en.md`
- `docs/website.md`: how to run, change and later publish the website. `docs/sales-opening.md`: what must be true before paid plans are sold.
- `docs/reference/prototype.html`: clickable prototype of the full vision (more than 1.0)
Before changing a Prisma model, read `docs/db-schema.md`. Before starting a task, read its section in `docs/tasks.md`.

## Stack
- Monorepo: pnpm workspaces + Turborepo. Node version from `.nvmrc`.
- `apps/mobile`: Expo + React Native + TypeScript (iOS and Android)
- `apps/api`: Express + TypeScript; also serves the public pages /privacy, /terms, /accessibility and /delete-account
- `apps/web`: the public website in he, ar and en: plain HTML and CSS from a small build script, no script in the browser, no form, no cookie (D63)
- `packages/shared`: shared types and Zod schemas, the legal texts (`src/legal`), prices and plan contents (`src/pricing.ts`), used by mobile, api and web
- Database: PostgreSQL + Prisma (in `apps/api`)
- Sign-in: email + one-time code; codes sent by a transactional email provider
- Reminders: local notifications scheduled on the phone (no server push, no email reminders in 1.0)
- Hosting: Render
- Not used, and not to be added without the owner's yes: Redis, BullMQ, any AI provider, any payment provider

## Commands
<!-- confirm after the monorepo is created -->
- `pnpm dev`: run api and Expo together
- `pnpm test`: all tests
- `pnpm --filter api prisma migrate dev`: new migration
- `pnpm --filter mobile start`: Expo only, scan with Expo Go
- `pnpm --filter "web..." build`, then `pnpm --filter web preview`: the website on this computer

## API structure (apps/api/src)
- `index.ts` starts the server; `app.ts` builds the Express app and mounts the routers; `config.ts` reads and validates env vars; `db.ts` creates the Prisma client; `email.ts` sends sign-in codes.
- `legal/`: page frame of the public pages `/privacy`, `/terms`, `/accessibility` and `/delete-account`; the texts are in `packages/shared/src/legal` (business details come from `LEGAL_*` env vars).
- `auth/`: code hashing, session tokens and the `requireAuth` middleware.
- `billing/`: who may use what, and payment notices. Sales are off and no provider is connected (D64).
- `routes/`: one file per area (`auth.ts`, `entries.ts`, `plan.ts`, `contact.ts`, `membership.ts`). For now a route validates the body with Zod, talks to Prisma and answers; there are no separate controller and service layers yet (planned when logic grows, see D39).
- Routes live under `/v1` (only `/health` is at the root). Lists take `?page` and `?limit` (default 50, max 100) and answer `{ items, page, limit, total }`. A breaking change gets `/v2`.
- Errors always answer `{ error: { code, message } }` through `sendError` in `http.ts`; the app reads `code`. Never send error text built from user data.
- Request log line: method, route pattern, status, duration. Nothing else.
- Status codes: 200 OK, 201 created, 204 no content (deletes, request-code), 400 invalid body, 401 not signed in, 404 not found or not yours, 409 already registered, 429 too many attempts, 413 body too large, 500 unexpected (generic message, no details).
- `apps/api/api.http` holds a manual check for every route, including failures. Update it when a route changes.

## Code rules
- TypeScript only. No `any`.
- Request bodies, queries and params are validated with Zod schemas from `packages/shared`.
- Every Prisma query on user data filters by the signed-in `userId`. No exceptions.
- Every API endpoint has a test that tries to read or change another user's data and expects 404.
- Money is stored as integer agorot (`amountAgorot Int`). Never floats. Currency is ILS only.
- Dates are stored in UTC and shown in Asia/Jerusalem.
- Monthly repeat on the 29th-31st falls back to the last day of shorter months.
- Default reminders: 2 days before at 09:00 and on the due date at 09:00, Israel time.
- Marking a bill paid cancels its scheduled notifications; a repeating bill then creates the next one.
- All user-facing text comes from `he`, `ar` and `en` translation files. No hard-coded UI text. Hebrew is the default.
- Every screen works right-to-left in Hebrew and Arabic and left-to-right in English.
- One-time codes: 6 digits, valid 10 minutes, single use, max 5 attempts, stored hashed.
- Code, comments and commit messages in English.
- Logs never contain amounts, names, emails, codes or tokens.
- Everything that was free in the app on 28 Dec 2026 stays free. Pro sells only new things (D65).

## How we work
- Before a change to more than one file: write a short plan and get it approved by the architect (D58). Ask the owner as well when the change alters scope or a decision, costs money, needs a new package, deletes something, or reaches real users.
- One task from `docs/tasks.md` at a time. Small steps; run `pnpm test` after each.
- Ask before installing any new package.
- Branches and releases (D46):
  - Every new task (a feature, a category, a deletion, any change) gets its own branch from `develop`, named `<type>/<short-name>` (for example `feat/reminders`, `fix/consent-text`). Never commit a task directly to `develop` or `main`.
  - Only when the task is finished and ready to merge, open a PR from its branch to `develop`. CI (`.github/workflows/ci.yml`: typecheck, tests, migrations on a fresh Postgres) must pass before merging (D48). Merging to `develop` needs no question to the owner when the architect approved the exact commit and CI is green; tell the owner afterwards (D58).
  - After merging, delete the task branch (D48).
  - Do not open a PR from `develop` to `main` right after a merge. Open it only when a planned group of tasks is all merged to `develop` and has sat there for several days (at least 3) with no new problems.
  - Only after that PR is merged: deploy the server (through `gh` and Render) and build the app.
  - Never deploy or build every day or every two days. The owner has up to 15 builds a month for Android and for iOS; plan builds to fit that budget and say how many are left before starting one.
  - Before the first release under this rule, turn off Render auto-deploy, so merges to `develop` do not go live. After the first `develop` -> `main` merge, point Render at `main` and deploy by hand.
  - No `staging` step for now (the old `staging` branch stays as it is, unused). Add it back only if the owner asks.
  - Never push to `main` directly.
- After each task, write the actual hours next to the estimate in `docs/tasks.md`.
- When I make or change a decision, add an entry to `docs/decisions.md`.
- When I ask to add, change or remove a rule here: update this file, then log it in `docs/decisions.md` ("CLAUDE.md updated: ...").
- If you make the same mistake twice, propose a new rule for this file.

## Company structure (D58)
- One company, on GitHub. Org file: `docs/company/ORG.md`; state: `docs/company/COMPANY-BRAIN.md`; tasks: `docs/company/WORKLOG.md`. How to run it: the `money-memory-company` skill.
- The CEO is the main chat with the owner. It hands each task to the manager who owns the area, checks the outcome and reports to the owner. The owner talks only to the CEO.
- Managers and workers are temporary helpers (subagents), defined in `.claude/agents/`. They open for a task and close when it ends. With no work, nothing is open. There are no permanent manager or worker chats.
- A manager (`group-lead`) writes the plan, briefs its worker and reads the real diff and test output. It does not make the change itself and writes no files. If it cannot open a helper, the CEO opens it for the manager.
- A manager has at most one worker at a time, never two: `worker`, or `quick-worker` for a very simple task (for example a text fix or one translation key). The plan says which. When in doubt, `worker`.
- The architect (`architect`, read-only) approves every plan before work starts and the exact commit before it is merged. Its approval is never the owner's yes.
- The CEO may do a very small job itself (a text fix, a note, a check) without a manager and a worker, and tells the owner each time. The architect still checks the result before it is merged. Never sign-in, permissions, money, personal data, the database, legal or consent texts, or a change to these rules.
- Models: CEO, managers and architect on Opus 5.6 (`claude-opus-5-6`), worker on Sonnet 5.6 (`claude-sonnet-5-6`), quick worker on Haiku 5.5 (`claude-haiku-5-5`).
- The CEO writes the company files, the hours in `docs/tasks.md` and the decision log, from the manager's report, on the task's branch before the architect checks the result.
- Only the owner approves: opening or closing a manager role, a release, a deploy, an app build, a payment, a new package, any deletion (a feature, files, data or an account; not a task branch that was merged), and any change to these rules.

## Never
- Secrets, API keys or passwords in code or in this file. Use `.env` (in `.gitignore`); keep `.env.example` without real values.
- Store passwords. Sign-in is by one-time code only.
- Edit a migration that has already run. Create a new one.
- Let a user finish signup without confirming 18+ and accepting the terms and privacy policy.
- Pre-tick any consent checkbox.
- Send marketing messages of any kind.
- Move money or execute payments.
- Use `sudo` to install anything.
