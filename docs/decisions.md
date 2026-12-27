# Money Memory: decision log

## What this log is for
1. Keep every product and technical decision in one place: what was decided, the alternatives, why, and what we gave up.
2. **Keep `CLAUDE.md` up to date.** Whenever the user asks for a change to how Claude works on this project, or a decision changes a rule, stack item, command or "never" item, update `CLAUDE.md` in the same change and record it here.
3. Be the source of truth when the PRD, RFC and code disagree.

## Rules for Claude
- Add a new entry for every decision the user makes or changes. Never rewrite an old entry: mark it `Replaced by Dxx` and add a new one.
- Fill every field. If the user did not give a reason, write "Not stated" instead of inventing one.
- The **CLAUDE.md** field is `Updated: <what changed>` or `No change`.
- When the user says "add to CLAUDE.md", "remember this", "from now on" or "always / never ...": update `CLAUDE.md`, then log it here.
- Keep `CLAUDE.md` under 100 lines. If it grows past that, propose what to move to `docs/` before adding more.
- Open questions go in the "Open" table, not as decisions.

## Entry template
```
### Dxx: <short title>
- Date: YYYY-MM-DD
- Status: Active | Replaced by Dxx
- Decision:
- Alternatives:
- Why:
- What we gave up:
- CLAUDE.md: Updated: ... | No change
```

## Decisions

| # | Date | Decision | Alternatives | Why | Gave up | Status | CLAUDE.md |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D1 | 2026-11-16 | iOS and Android from one Expo codebase | Native per platform; web app | One builder, one codebase | Some native-only features | Active | Stack |
| D2 | 2026-11-16 | AI provider switchable between Claude and OpenAI | One provider | Flexibility | Simplicity | Replaced by D17 | - |
| D3 | 2026-11-16 | Hebrew, Arabic and English in v1 | Hebrew only first | Reach all three audiences | Speed; more testing | Active (see D14) | Code rules |
| D4 | 2026-11-18 | AI assistant is read-only | Add with confirmation; full actions | Lowest security risk (OWASP excessive agency) | Convenience | Active | AI section |
| D5 | 2026-11-18 | Shekel only | Currency label; multi-currency | Smaller scope | Users with foreign currency | Active | Code rules |
| D6 | 2026-11-18 | Sign-in with email, Apple, Google | Email only; phone SMS | Covers both stores | Phone sign-in | Active | No change |
| D7 | 2026-11-18 | Reminder default: 2 days before 09:00 and on due date | 1 day before; no default | Clear default | - | Active | No change |
| D8 | 2026-11-18 | Delete receipt images and raw SMS after extraction | Keep image; user chooses | Less sensitive data held | Viewing receipts later | Active | AI + Never |
| D9 | 2026-11-18 | Users must be 18+ | 16+; ask lawyer | Avoid minors' consent rules | Younger users | Active | Never |
| D10 | 2026-11-18 | Home leads with spending, then action cards, then payments | Payments first; split tabs | Product purpose: know and plan spending | - | Active | Description |
| D11 | 2026-11-18 | Monthly budget per category and a savings goal | Budget only; goal only | Plan and save | - | Active | Description |
| D12 | 2026-11-18 | Live actions are cards on Home; savings tips are rule-based | Push nudges; AI tips | Low risk, no AI needed | AI advice | Active | Description |
| D13 | 2026-11-18 | One builder (founder with Claude and Cursor) | Two devs; team | Reality | - | Active | No change |
| D14 | 2026-11-18 | Keep three languages in v1 (CTO flagged as costly) | Hebrew only; Hebrew + Arabic | Founder's choice | Launch speed | Active | Code rules |
| D15 | 2026-11-18 | Two releases | One launch; AI first | Smaller first launch | R1 without AI and payment | Active | Description |
| D16 | 2026-11-18 | Store billing; in-app Cancel opens store cancel page | External payment; no payment | Fits store rules (verify) | Store fee; cancel outside app (lawyer) | Active | No change |
| D17 | 2026-11-18 | One AI provider behind an interface | Two providers | One test set, one agreement | Instant switching | Active | Stack |
| D18 | 2026-11-18 | Receipt scanning with AI vision, monthly limit | On-device OCR; no scanning | Accuracy in Hebrew | Cost per scan (unknown) | Active | No change |
| D19 | 2026-11-18 | Managed backend with per-user access rules | Own server; phone only | Ready isolation | Control | Replaced by D23 | - |
| D20 | 2026-11-18 | Local notifications + one email with send log | Server push; push only | Works offline | Harder measurement | Active | Code rules |
| D21 | 2026-11-18 | Offline is read-only | Full offline; always online | No sync conflicts | Adding offline | Active | No change |
| D22 | 2026-11-18 | Metrics from own DB events, no names or amounts | External analytics; survey | Privacy, no extra processor | Ready dashboards | Active | Code rules |
| D23 | 2026-11-18 | Course stack: Expo, Next.js, Express + TS, PostgreSQL + Prisma, Redis + BullMQ, Zod, hosted on Render | Managed backend (D19); Railway | Course requirement | Built-in isolation: replaced by a userId rule and a cross-user test per endpoint | Active (confirmed 2026-11-18) | Updated: stack, userId rule, cross-user test |
| D24 | 2026-11-18 | Decision log keeps CLAUDE.md up to date on request | Update CLAUDE.md manually | One place, no drift | - | Active | How we work |
| D25 | 2026-11-18 | Build budget for version 1.0 is 60 hours (10 h/week × 6 weeks) | 100 h; 150 h | Founder's answer (session 11) | Everything that does not fit 60 h | Replaced by D32 | No change |
| D26 | 2026-11-18 | Version 1.0 = Must only (9 tasks, about 49 h + 20% buffer ≈ 59 h). See "MVP prioritization" below | Must + top RICE items; the full Release 1 from D15 | Must alone fills the 60 h budget once the 20% buffer is added | Budgets, savings goal, action cards, subscriptions screen, snooze move to 1.1 | Active (confirmed 2026-11-18) | Updated: CLAUDE.md now builds version 1.0 only, scope in docs/tasks.md |
| D27 | 2026-11-18 | Version 1.0 in Hebrew only, with RTL and translation files ready; Arabic and English in 1.1 | Keep three languages (D14) and cut other Must items | Three languages do not fit 60 h; translation files keep the later switch cheap | Arabic and English speakers at launch | Rejected by founder (D14 kept) | No change |
| D28 | 2026-11-18 | Version 1.0 sign-in by email only; Apple and Google in 1.1 | Email + Apple + Google (D6) | Saves about 5 h; must check whether store rules then require Apple sign-in | One-tap sign-in | Active (confirmed 2026-11-18); method in D34 | Updated: sign-in line |
| D29 | 2026-11-18 | Version 1.0 reminders are local notifications only; server email (and Redis + BullMQ) moves to 1.1 | Local + email (D20) | Email + queue cost about 10 h; local notifications cover the core promise | A backup channel for users who turned notifications off | Active (confirmed 2026-11-18) | Updated: Redis/BullMQ removed from 1.0 stack |
| D30 | 2026-11-18 | Concierge (manual) work in 1.0 instead of building: data export on request by email; onboarding the first users personally; privacy and terms as one static page instead of a Next.js site | Build export, website and onboarding | Each happens rarely at first; build when it hurts | Self-service export and a marketing site | Active (confirmed 2026-11-18); export must still meet Amendment 13 response duties (Q6) | Updated: no apps/web; api serves the legal page |
| D31 | 2026-11-18 | Primary metric in 1.0 is computed from bill rows (due date, paid flag), no separate event system | Event table (D22) in 1.0 | The data already exists; saves work | Fine-grained funnel data | Active (confirmed 2026-11-18); D22 moves to 1.1 | No change |
| D32 | 2026-11-18 | Version 1.0 budget raised to 72 hours (about 7 weeks × 10 h) | Machine translation reviewed later; cut a Must item | Keep three languages (D14) without cutting Must | About one more week | Active | No change |
| D33 | 2026-11-18 | Monorepo for 1.0: apps/mobile, apps/api, packages/shared. No apps/web, no Redis | Full course layout with an empty web app | Build only what 1.0 uses | Course layout parity | Active | Updated: stack and setup prompt |
| D34 | 2026-11-18 | Sign-in by email + 6-digit one-time code; a transactional email provider sends codes only | Email + password; ready-made auth service | No stored passwords; small extra vendor | One-tap sign-in (1.1) | Active | Updated: sign-in and one-time-code rules, "Never store passwords" |
| D35 | 2026-11-18 | Start with task 0: a throwaway reminder spike before product code | Build reminders directly in task 6 | Biggest technical risk (RFC section 8), cheapest early test | About 4 hours | Active | Updated: tasks.md order |
| D36 | 2026-11-18 | Kickoff pack: CLAUDE.md, docs/ (tasks, prd, rfc, architecture, db-schema, setup, screens, decisions, cto-meeting, reference prototype), .cursor/rules, .nvmrc, .gitignore, .env.example | Start from the course template only | Everything Claude Code needs from the first session | - | Active | Updated: Docs section |
| D37 | 2026-11-29 | Visual style for 1.0: mix the Stitch sets. Green (Hebrew-first) for sign-in, consent and forms; purple accent for Home. Only 1.0 screens are built; budgets, AI, scanning, goals and snooze from the Stitch pack stay out of scope. Mobile app uses no new packages in this pass (own RTL helpers, no navigation library, no date picker). | Green only; purple only | Owner choice; keeps scope per CLAUDE.md | Possible visual inconsistency between screens; revisit after first user feedback | Active | Updated: apps/mobile screens, docs/design |
| D38 | 2026-11-29 | Scope widened by the owner: after version 1.0 the Stitch screens Debts, Subscriptions, Budget and savings, and Settings are built too. Real server connection and local reminders are built now. Dev sign-in code allowed only on the development environment (ALLOW_DEV_CODE, refused when APP_ENV=production) until an email provider is chosen. | Keep 1.0 only | Owner request | Strict 1.0 scope and the 72-hour budget (D32) | Active | Updated: scope line in CLAUDE.md (CLAUDE.md updated: scope widened, D38) |
| D39 | 2026-11-29 | Meeting 14 added to the project: CLAUDE.md now has an API structure section and apps/api/api.http lists a manual check for every route. Routes keep Zod validation and Prisma calls inline; the split into controllers and services waits until logic grows. | Split into route, controller, service now | Course meeting 14 | Smaller change while the API is still small | Active | CLAUDE.md updated: API structure section |
| D40 | 2026-12-02 | Meeting 17 added: all API routes live under /v1 (only /health stays at the root). Every error answers { error: { code, message } }. Lists are paged with ?page and ?limit (default 50, at most 100) and answer { items, page, limit, total }. Requests are logged as method, route pattern, status and duration only. JSON body limit is 100 KB. Basic security headers are set by hand; helmet, cors and express-rate-limit are not installed (no new packages without approval; code attempts are already limited per email). | Install helmet, cors and express-rate-limit now | Course meeting 17, OWASP | One client only, so changing the contract now is cheap; fewer dependencies | Active | CLAUDE.md updated: API structure section (REST rules, error format, logging) |
| D41 | 2026-12-02 | Meeting 18 added: personal data map (`docs/privacy-data-map.md`) and privacy policy drafts in Hebrew and English (`docs/privacy-policy.he.md`, `.en.md`), both drafts for a lawyer's review. Retention fixed in code: delete account also removes the sign-in codes stored for the email, and codes and sessions expired for more than a day are removed on each code request. Spending, income and debt entries are treated as data of special sensitivity. | Leave codes to expire in the table forever | Course meeting 18, Amendment 13 | Data must not outlive the account; no new package needed | Active | CLAUDE.md updated: Docs list now includes the privacy data map |
| D42 | 2026-12-02 | The owner supplied the nine Stitch pages (Home, History, Plan, Add entry, Receipt scanning, Bills and Debts, Subscriptions, AI assistant, Account) and asked for all of them. Built now: all pages, with these choices: (1) the assistant is rule-based quick answers computed on the phone from the person's own data, no AI provider and no data leaves the app; (2) bank-SMS paste is parsed on the phone; (3) camera receipt scan with an OCR service is a later stage and needs the owner's choice of service, key in Render env vars only, and a privacy policy change; (4) Expo packages approved: expo-notifications, @react-native-community/datetimepicker, react-native-svg, expo-image-picker; (5) design elements that conflict with our rules are left out: paid plan and upgrade box, free-plan query counter, WhatsApp debt nudges, monthly insights opt-in (no marketing, no paid plan), user name and photo (not collected), and the 'zero-knowledge local encryption' claim (false: data is stored on the server). New data: subscription kind, cancelledAt, installments, Budget, SavingsGoal (docs/db-schema.md). | Follow the designs exactly | Course project scope, CLAUDE.md Never list, privacy policy accuracy | A truthful privacy text matters more than matching a mock-up; snooze needs reminders (expo-notifications) | Active | None to CLAUDE.md (rules unchanged) |
| D43 | 2026-12-02 | The owner asked to make the app safe from legal claims. Done: public Hebrew and English pages /privacy, /terms and /accessibility served by the API (text in apps/api/src/legal/content.ts, business details from env vars LEGAL_NAME, LEGAL_ID, LEGAL_ADDRESS, PRIVACY_EMAIL, LEGAL_EMAIL_PROVIDER, LEGAL_EFFECTIVE_DATE); the API refuses to start with APP_ENV=production if any is empty; sign-up and Account screens open these pages; pages have no scripts, cookies or tracking. Arabic readers see the English page for now. The texts are drafts and must be reviewed by an Israeli lawyer before real users. No promise of legal safety is made. | Pages in the API, text in code | One static page was already the plan (concierge MVP); env vars keep the owner's ID and address out of git | Using code, not markdown files, avoids a build copy step; a missing detail must never be published as blank | Active | CLAUDE.md API structure: added legal/ line |
| D44 | 2026-12-02 | After the compliance audit (docs/compliance/audit-2026-12-02.md) the owner chose: (1) sign-up has a third, unticked checkbox with a separate explicit consent to keep financial data, stored as its own `Consent` row (type `financial`, privacy-policy version); the API refuses sign-up without `acceptedFinancial: true` (new migration 20261202000200 adds the enum value); (2) Arabic readers are sent to the Hebrew legal pages (the binding version) with a short Arabic note, until a reviewed Arabic translation exists; (3) the accessibility statement gets an update date, the aimed standard (not claimed as met), the Arabic limitation and a contact line; accessibility coordinator name and phone stay "not yet named" until the owner sends them; (4) a one-line privacy notice with a link sits under the email field on the sign-in screen. | Separate explicit consent; Hebrew for Arabic | The audit rated finding 1 high; financial data is sensitive data after Amendment 13 | One extra checkbox adds one tap; accepted. Hebrew-for-Arabic is a stop-gap, a real translation needs a native reviewer and a lawyer | Active | None |
| D45 | 2026-12-19 | The owner set the company structure: the main session is the CEO and does not do tasks or run subagents; it delegates to managers and oversees them. Managers delegate to workers and supervise them. All approvals (opening, closing or archiving sessions, firing a worker) go through the CEO only; the owner does not approve managers or workers directly. New managers need the owner's approval; each has a named role and at least one active worker session. | CEO delegates, never executes | Owner's decision | Every role is a separate session with its own token use; with no managers yet, any task first needs a manager approved by the owner | Replaced by D58 | CLAUDE.md updated: added "Company structure (D45)" |
| D46 | 2026-12-19 | The owner set the branch and release flow: each new task on its own branch from develop; PR to develop only when the task is ready; PR from develop to main only after a planned group of tasks is merged and has sat on develop for several days (at least 3); deploy (gh/Render) and app build only after that; never deploy or build every day or two; up to 15 builds a month for Android and for iOS. Replaces "work on develop; promote develop -> staging -> main". | Feature branches, batched releases | Owner's decision; build quota | Until Render is switched to deploy from main, a push to develop could still auto-deploy; staging dropped unless the owner asks for it. Owner left the open points to the CEO ("do what you see is fit"): no staging, at least 3 days on develop, Render auto-deploy off until the first main release, then deploy from main | Active | CLAUDE.md updated: "Branches and releases (D46)" replaces the Branches line |
| D47 | 2026-12-19 | The owner set models and worker count: managers on Opus 5.5, workers on Sonnet 5.5, Haiku 5.5 only for a task that is very simple; each manager has exactly one worker, not two. | Opus 5.5 / Sonnet 5.5 / Haiku 5.5, one worker per manager | Owner's decision; cost | The manager judges "simple" in its plan and the CEO approves it | Replaced by D58 | CLAUDE.md updated: models and one-worker lines in "Company structure" |
| D48 | 2026-12-19 | From lesson 17: CI on GitHub Actions for every PR and push to develop and main (typecheck, tests, migrations on a throwaway Postgres 17); merge only when green; delete the task branch after merging. The owner told the CEO to do the open work directly ("go and do it your self"), so this one was done by the CEO, not routed. | GitHub Actions CI | Teacher's lesson; catches broken code before merge | Uses GitHub Actions minutes (free tier is enough for this size); branch protection is a GitHub setting the owner turns on | Active | CLAUDE.md updated: CI and delete-branch lines in "Branches and releases" |
| D49 | 2026-12-19 | The owner asked for an Android APK now ("bild the apk"), before the first develop -> main release. One-time exception to D46 for a test build from develop (EAS profile "preview", internal APK). Android package and iOS bundle id set to com.moneymemory.app. | Test APK from develop | Owner's order | Uses 1 of 15 Android builds this month; package name is hard to change after store release | Active | None |
| D50 | 2026-12-22 | Contact form in the app (Account > Contact us). Signed-in users only; the message goes to the owner's inbox (`CONTACT_TO`) through the existing Resend sender, with the account email as reply-to. Max 3 messages per user per hour. The message is not stored and never logged. Gmail SMTP was rejected: Render's free plan blocks outbound SMTP ports 465 and 587 (the connection times out). Email goes over HTTPS instead, with `EMAIL_TRANSPORT` choosing Resend's API or the Gmail API (OAuth refresh token, scope gmail.send; the owner chose Gmail API on 2026-12-23). The Google OAuth app must be "In production" or its refresh token expires after 7 days. Marketing email stays out (CLAUDE.md "Never"). | Gmail SMTP; a public (signed-out) form; storing messages in the database | Owner asked for a contact form ("do what is best") | Signed-out visitors cannot write; the hourly limit resets if the server restarts | Active | None |
| D51 | 2026-12-23 | Stay signed in: the session token is kept in the phone's secure storage (`expo-secure-store`, new package), readable only while the phone is unlocked and never copied to another phone. Sign out now ends the session on the server too. An ended session returns to sign-in with an explanation. | expo-secure-store | The owner asked for autonomous work on the project after being asked twice about this package | On iPhone the saved token can survive deleting and reinstalling the app, until the 30-day session ends | Active | None |
| D52 | 2026-12-23 | Money totals: a bill, subscription or debt marked paid counts as money out on the day it was paid (Israel time), and a debt paid back counts as money in. Before, marking a bill paid made the money left go up. Paid bills have no category and appear on their own line. New `POST /v1/obligations/:id/undo-done` behind an Undo button; it answers 409 `next_paid` when the next payment was already paid. | Count at payment date | The old total was wrong | Someone who also enters the same payment by hand as an expense counts it twice; the 'charged twice' check does not cover that yet | Active | None |
| D53 | 2026-12-23 | Forecast and insights are calculated on the phone, with no AI provider. 'Left to spend' = income this month - spent - still due this month. Usual everyday spending is added only after 30 days of entries. Insights: price increase, duplicate subscription, same purchase twice in a day, an expense that looks monthly. They ask, never change data. Dismissed insights are kept on the phone as short hashes. | Rule-based | Same reasons as D42; answers can be checked by hand | Quality depends on what the person enters | Active | None |
| D54 | 2026-12-23 | Reminders (task 6): local notifications 2 days before and on the due date at 09:00 Israel time, off until the person turns them on. Rolling window of the nearest 60 (an iPhone keeps 64), rebuilt on every change and every time the app opens. Name and amount are hidden on the lock screen unless switched on. Signing out removes them all. | expo-notifications (approved in D42) | Privacy; phone limits | Android may deliver some minutes late, because the exact-alarm permission is not requested. Still to be tested on a real iPhone and Android phone | Active | None |
| D55 | 2026-12-23 | New look: three themes (Sage by default, Green, Purple), light, dark or like the phone. One drawn icon set (`react-native-svg`, approved in D42) replaces emoji. Motion follows docs/design/motion-and-themes.md and stops when the phone asks for less motion. A test checks text contrast in all six palettes. The 'Scan receipt, soon' card was removed: no buttons that do nothing. | Theme tokens | Owner's design brief | The primary greens are darker than in Stitch, because the pastel green failed the 4.5:1 contrast rule | Active | None |
| D56 | 2026-12-23 | Lockfile committed and mobile versions pinned to what Expo SDK 58 expects; CI installs with `--frozen-lockfile`. Installs had drifted to React Native 0.89.1 while the SDK expects 0.88.2. | Pin | Same versions for everyone | Render keeps `--no-frozen-lockfile` until the next release | Active | None |
| D57 | 2026-12-27 | Sign-in and server hardening after a check against the OWASP Top 10: a try is taken in the database before the code is compared, so guesses sent together cannot pass the 5-try limit; the hourly code limit holds for requests sent together, and a code whose email failed does not count; savings deposits are added by the database, so none is lost; email calls stop after 10 seconds; HSTS header; the server refuses to start on Render with `ALLOW_DEV_CODE`; `render.yaml` has auto-deploy off and the database closed to the internet. | Limit per internet address (needs a check of what Render sends as the client address first); a total daily email cap (one attacker could then block sign-in for everyone) | OWASP Top 10:2025, owner's order | Before the next deploy the Render setting `ALLOW_DEV_CODE` must be removed and `EMAIL_TRANSPORT` set, or the deploy stops and the old version stays live | Active | None |
| D58 | 2026-12-27 | Company reorganized, each point chosen by the owner: one company (GitHub; the one on the owner's computer is retired); the main chat is the CEO; managers and workers are temporary helpers instead of permanent chats; one manager (Technology) with one worker at a time; the architect approves plans and results; the CEO may do very small jobs itself without a manager and a worker, and the architect still checks them; merging to `develop` needs no question when the architect approved and CI is green; models move to Opus 5.6 and Sonnet 5.6, Haiku 5.5 stays for very simple tasks. | Keep the company on the computer; keep permanent chats; CEO approves plans; stay on the 5.5 models; add a Business manager; two workers; ask before every merge | Two companies contradicted each other, the permanent chats on GitHub were never opened, and since 23 Dec all work was done in one chat | A worker that keeps its memory between tasks; every architect check uses tokens; the cost difference of the 5.6 models was not checked | Active | Updated: added `.claude/agents/` (four helpers); removed `docs/company/start-prompts/tech-manager.md` and the project's copy of the general `company-brain` skill (the owner agreed to both); "Company structure" rewritten; plan and merge approval lines in "How we work" |
| D59 | 2026-12-27 | Paying a repeating item ahead needs a second, deliberate press. 'Mark paid' shows only when the next payment is close: 2 days for weekly, 7 for monthly, 30 for yearly. Before that the card shows 'Paid <date>, next payment <date>' (or just the due date if nothing was paid yet) and a small 'Pay early' that asks to confirm the name, amount and date. The rule follows the repeat, so it covers bills, debts, installments and money owed to me. The message names the item and its next date and sits at the bottom, above the tab bar. Home leaves out a weekly item that was just paid. So a row in the later list may show 'Pay early' instead of 'Mark paid' (docs/tasks.md section 7). | Create the next item only near its date (needs a server change); block early payment completely | The owner paid a yearly bill from 2029 to 2034 in ten seconds: the next one appeared in the same place with the same button | One more press for people who really pay ahead; the message covers the bottom of the screen for up to 7 seconds | Active | None |
| D60 | 2026-12-27 | Scope widened by the owner's brief of 27 Dec: after a clean-up of the app (phase 1), an AI assistant, a public website with prices, a paid plan and preparation for companies are in scope too, one phase at a time. Phase 1 (this change): amounts with Arabic digits and thousands separators, names up to 120 characters, layouts on narrow phones, a true remark about the biggest category, a limit of sign-in and contact requests per network address, sign out on all devices, a public page on deleting the account, an app icon. The address limit stays off until `TRUST_PROXY_HOPS` is set and tested on the server. | Keep D38 only | Owner's brief: a commercial launch | More work before launch. Not part of this decision and still needing the owner's yes: an AI provider and sending data to it, a payment provider, any new package, a release, showing it to real users | Active | None yet: the scope line in CLAUDE.md still says D38 and waits for the owner's yes |
| D61 | 2026-12-27 | The assistant understands more questions and gives more answers, all calculated on the phone: what is going up, can I save an amount, next week's payments, yearly cost of subscriptions, suggested limits, and five how-to answers. It says when it is not sure and offers the nearest questions. It stays read-only (D4): suggested limits are shown with a button to Plan, nothing is saved for the person. A pasted bank message with an unclear amount is refused instead of guessed. | A 'Set limit' button in the answer (changes D4, needs the owner's yes) | Owner's brief of 27 Dec, phase 2 | This is not the AI service from the brief: no provider is connected and no question leaves the phone. Free wording is still missed sometimes | Active | None |
| D62 | 2026-12-27 | The month forecast counts every payment of a repeating item up to the end of the month: each week of a weekly bill, and every missed payment until it is marked paid. 'Left to spend', the forecast, 'Can I afford it?' and 'Can I save?' use it. | Count the item once, on its saved date (as before) | A weekly bill of ₪100 took ₪100 off the month instead of ₪400-500, so the answers were too optimistic. Marking a late payment paid no longer changes the number | Someone who never presses 'Mark paid' sees all missed payments taken off, and the number on Home can drop a lot | Active | Closes Q15 |
| D63 | 2026-12-28 | A public website in Hebrew, Arabic and English lives in `apps/web`: plain HTML and CSS from a small build script, no script in the browser, no form, no cookie, no outside request. It replaces D30 and D33 ("no website, only a legal page"). The legal texts have one source, `packages/shared/src/legal`, printed by the server and by the site (moved from `apps/api/src/legal`, D43). Prices sit in one file (Pro ₪24.90 a month or ₪199 a year) and are shown as planned; sales are off, and the build refuses to open them while a plan limit is undecided. No Log in or Sign up button until those pages exist. | A framework such as Next.js (a new package); link to the server's legal pages | Owner's brief of 27 Dec, phase 3 | Not published: needs a domain, business details, a lawyer, an Arabic reader and the owner's yes | Active | Replaces D30, D33. CLAUDE.md still says there is no website and names the old legal folder; both lines wait for the owner's yes |

## Open

| # | Question | Owner | Notes |
| --- | --- | --- | --- |
| Q1 | ~~Confirm D23 replaces D19~~ | Founder | Closed: confirmed |
| Q2 | ~~Redis + BullMQ in v1?~~ | Founder | Closed: not in 1.0 (D29, D33); revisit with email reminders in 1.1 |
| Q3 | ~~Next.js or a static page?~~ | Founder | Closed: static page from api (D30, D33) |
| Q4 | OKRs | Founder | Not written yet |
| Q5 | Plan prices and free AI limit | Founder | Needs market check |
| Q6 | Especially sensitive data and DPO under Amendment 13 | Lawyer | |
| Q7 | Store cancellation vs consumer-law duties | Lawyer | Affects S5 |
| Q8 | Arabic reviewer | Founder | |
| Q9 | Local-notification limits per OS | CTO | Test with a throwaway app first |
| Q10 | Commands in CLAUDE.md | CTO | Confirm after the monorepo is created (not blocking) |
| Q11 | ~~Confirm D26-D31~~ | Founder | Closed: confirmed, except D27 (rejected) |
| Q12 | Sign in with Apple required? | CTO | Apple's rule targets apps that use third-party sign-in; email one-time code should not trigger it. Verify current guideline before store submission (not blocking) |
| Q13 | Apple requires in-app account deletion when an app offers account creation: confirm current rule | CTO | Kept as Must (task 9) |
| Q15 | ~~Weekly bills counted once in the month's forecast~~ | Technology | Closed: D62 |
| Q16 | The assistant's 'What bills are due?' counts one payment per item, so its total can be lower than the forecast | Technology | Open since 27 Dec 2026 |
| Q14 | Estimates are the CTO's first guess, not a session-10 breakdown | Founder | Record actual hours per task to improve the next estimate |

## MVP prioritization (session 11, 18 Nov 2026)

**Budget:** 60 hours at the time (D25); raised to 72 hours by D32 to keep three languages. Current task list: `docs/tasks.md`. Estimates in hours: optimistic / likely / pessimistic; expected = (O + 4×L + P) ÷ 6. These are first guesses, not measured.

### MoSCoW

| Group | Capabilities |
| --- | --- |
| **Must** (no product without it) | Sign-in by email with 18+ confirmation and terms/privacy consent; add, edit, delete bills, expenses, income, debts and money owed; repeating bills with Mark paid; local reminders (default 2 days before 09:00 and on the due date); Home with spending this month and upcoming/overdue payments; Hebrew, Arabic and English UI with RTL (D14, D32); delete account; privacy page |
| **Should** | Action cards on Home; monthly budget per category; subscriptions screen with total; snooze; Arabic and English; email reminders |
| **Could** | Savings goal; rule-based savings tips; Apple and Google sign-in; in-app data export; Next.js website |
| **Won't (1.0)** | Receipt and SMS scanning; AI assistant; paid plan and store billing; marketing opt-in and emails; multiple currencies; full offline editing; event analytics system; Open Banking; WhatsApp/SMS reminders |

### Must tasks and estimate

| # | Task | Part | Size | O | L | P | Expected |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Project setup, environments, deploy to Render | Infra | S | 2 | 4 | 8 | 4.3 |
| 2 | Database tables with Prisma (users, items, expenses, consents) | DB | M | 3 | 5 | 8 | 5.2 |
| 3 | Email sign-in, 18+ confirmation, consent record | App + server | M | 4 | 6 | 12 | 6.7 |
| 4 | Add, edit, delete entries (one form for all types) | App + server | M | 4 | 7 | 12 | 7.3 |
| 5 | Repeating bills and Mark paid | App + server | M | 3 | 5 | 8 | 5.2 |
| 6 | Local reminders: schedule, cancel on paid, defaults | App | M | 4 | 6 | 12 | 6.7 |
| 7 | Home: spending this month, upcoming and overdue | App | M | 4 | 5 | 9 | 5.5 |
| 8 | Hebrew translation files and RTL | App | M | 3 | 5 | 8 | 5.2 |
| 9 | Delete account and privacy page | App + server | S | 2 | 3 | 5 | 3.2 |
| | **Total** | | | | | | **49.2** |
| | **With 20% buffer** | | | | | | **≈ 59** |

Result: Must alone uses the 60-hour budget. Nothing from Should or Could fits 1.0.

### RICE for Should and Could

Reach = estimated users affected per 100 active users in the first quarter (no real user data yet). Impact: 3 huge, 2 big, 1 medium, 0.5 small. Confidence is 50% where nothing was validated in interviews, 80% where the need is clear from the PRD.

| Capability | R | I | C | E (h) | RICE | Why these numbers |
| --- | --- | --- | --- | --- | --- | --- |
| Subscriptions screen with total | 60 | 1 | 80% | 3 | 16.0 | Most users pay subscriptions; reuses existing entries |
| Action cards on Home | 90 | 2 | 50% | 6 | 15.0 | Everyone opens Home; core of "live actions", but unvalidated |
| Monthly budget per category | 70 | 2 | 50% | 6 | 11.7 | Central to "plan spending"; unvalidated |
| Snooze | 50 | 0.5 | 80% | 2 | 10.0 | Small convenience, cheap |
| Apple and Google sign-in | 70 | 0.5 | 80% | 5 | 5.6 | Faster signup, not essential |
| Rule-based tips | 60 | 0.5 | 50% | 3 | 5.0 | Nice nudge, unproven |
| Savings goal | 40 | 1 | 50% | 5 | 4.0 | Valuable to savers only |
| Arabic and English | 30 | 2 | 50% | 10 | 3.0 | Big for those users; share unknown |
| Email reminders (+ queue) | 60 | 1 | 50% | 10 | 3.0 | Backup channel; heavy to build |
| Next.js website | 20 | 0.5 | 50% | 5 | 1.0 | A static page covers 1.0 |
| In-app data export | 5 | 0.5 | 80% | 3 | 0.7 | Rare request; manual first |

### Roadmap

| Version | When | Contents |
| --- | --- | --- |
| **1.0 (MVP)** | Now, 60 h | The 9 Must tasks |
| **1.1** | After launch, by RICE | Subscriptions screen, action cards, budgets, snooze, Apple/Google sign-in, tips, savings goal, Arabic and English, email reminders |
| **2.0** | By what we learn | Receipt and SMS scanning, read-only AI assistant, paid plan with store billing, website, in-app export |

### Manual instead of built (concierge MVP)
- Data export: the founder sends it by email on request.
- First users: onboarded personally, which doubles as the interviews still missing (O1).
- Privacy and terms: one static page, linked from the stores.
