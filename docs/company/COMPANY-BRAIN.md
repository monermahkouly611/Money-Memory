# Company brain: Money Memory

State file, not a rules file. Rules live in CLAUDE.md (D45) and docs/decisions.md.

## 1. Goal and product stage

- Goal: a personal finance app for adults in Israel that tracks money and reminds before payments are due.
- Stage: build. Nine screens done, legal pages live on Render (dev), compliance fixes deployed. Not yet tested on a phone by the owner.

## 2. Owner's standing decisions

- 2026-12-19, D45: "As the CEO, you do not execute tasks or run sub-agents yourself. Instead, you delegate tasks to managers and oversee their execution. All approvals ... are handled exclusively through you."
- 2026-12-19: plan approval. No architect agent or global rule file is installed. Until one is, every plan is written by the manager and approved by the CEO (D45). Changes to more than one file still need an approved plan (CLAUDE.md "How we work").
- 2026-12-19, D46: "כאשר יש משימה חדשה אנחנו לא פותחים אותה על ענף develop ... ואסור ככלל ש deploy או build יתבצעו כל יום או כל יומיים, יש לי עד 15 בניות בחודש עבור אנדרואיד ועבור ios". Full rule: CLAUDE.md "Branches and releases (D46)".
- Builds used this month (December 2026): Android 0 (1 planned: test APK, D49), iOS 0. Deploys from main: 0.
- 2026-12-19, D47: "תוודא שהעובדים הם במודל סונט 5.5 והמנהלים ב אופיוס 5.5 ולכל מנהל יש עובד אחד ולא 2. אם המשימה היא מורכבת שהעובד ייפתח רגיל במודל סונט 5.5 ואם המשימה היא פשוטה מדי שהעובד ייפתח במודל הייקו 5.5".

## 3. Head counts (written by the CEO only)

- Managers: 1 (Technology, app and server). Owner, 2026-12-19: "1 (Recommended)", role "Accept (Recommended)".
- Technology: max 1 concurrent worker. Owner, 2026-12-19: "1 (Recommended)"; again 2026-12-19: "לכל מנהל יש עובד אחד ולא 2".
- Models: managers Opus 5.5; workers Sonnet 5.5, Haiku 5.5 only for very simple tasks (D47).
- CEO: this chat. Owner, 2026-12-19: "Yes, this session is the CEO (Recommended)".

## 4. Departments and areas

### Technology (Technology manager writes here)

- Areas: apps/mobile, apps/api, packages/shared, Render, docs that describe them.

## 5. Cross-department dependencies

- none open

## 6. Decisions log

| date | who | what | why |
|---|---|---|---|
| 2026-12-19 | CEO | Company set up: CEO, Technology manager, 1 Mobile developer (Sonnet) | Owner's answers to the setup questions |
