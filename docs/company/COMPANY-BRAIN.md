# Company brain: Money Memory

State file, not a rules file. Rules live in CLAUDE.md (D58) and docs/decisions.md.

## 1. Goal and product stage

- Goal: a personal finance app for adults in Israel that tracks money and reminds before payments are due.
- Stage: test. The app is built and merged to `develop`. The server runs on Render with the 2 Dec version of the code and a new test database (ends 26 Jan 2027). The newest app version, the website (`apps/web`) and the server base for paid plans are merged but not live, and not yet tested on a real phone.

## 2. Owner's standing decisions

- 2026-12-27, D58: the reorganization. The owner chose each point in two rounds of questions, then answered "yes" to the full list of changes. Replaces D45 and D47.
- 2026-12-19, D46: "כאשר יש משימה חדשה אנחנו לא פותחים אותה על ענף develop ... ואסור ככלל ש deploy או build יתבצעו כל יום או כל יומיים, יש לי עד 15 בניות בחודש עבור אנדרואיד ועבור ios". Full rule: CLAUDE.md "Branches and releases (D46)".
- Builds used this month (December 2026): Android 0 (1 planned: test APK, D49), iOS 0. Deploys from main: 0.

## 3. Head counts (written by the CEO only)

- Managers: 1 (Technology). Owner, 2026-12-27: "Technology only (Recommended)".
- Technology: max 1 worker at a time. Owner, 2026-12-27: "One at a time (Recommended)".
- CEO: the main chat. Owner, 2026-12-27: "GitHub, this chat is CEO (Recommended)".

## 4. Departments and areas

### Technology (written by the CEO from the manager's report)

- Areas: apps/mobile, apps/api, packages/shared, Render, security, testing, docs that describe them.

## 5. Cross-department dependencies

- none open

## 6. Decisions log

| date | who | what | why |
|---|---|---|---|
| 2026-12-19 | CEO | Company set up: CEO, Technology manager, 1 Mobile developer (Sonnet) | Owner's answers to the setup questions |
| 2026-12-27 | Owner, written by the CEO | Company reorganized (D58): one company, temporary helpers, architect approves | Two companies contradicted each other |
