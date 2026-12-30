# Money Memory: tasks

Sections 0 to 9 are version 1.0. Sections 10 and up follow the owner's brief of 27 Dec 2026 (D60).

Budget: **72 hours** (D32). Estimates in hours: optimistic / likely / pessimistic; expected = (O + 4×L + P) ÷ 6. First guesses by the CTO; write the actual hours after each task.

| # | Task | Part | Size | O | L | P | Expected | Actual | Status (23 Dec) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | Reminder spike: throwaway test of local-notification limits | Mobile | S | 2 | 4 | 6 | 4.0 | | Partly: iPhone tested, Android not; result not in decisions.md |
| 1 | Monorepo, environments, deploy api to Render | Infra | S | 2 | 4 | 8 | 4.3 | | Done |
| 2 | Database tables with Prisma | API | M | 3 | 5 | 8 | 5.2 | | Done |
| 3 | Email one-time-code sign-in, 18+, consent | Mobile + API | M | 5 | 7 | 14 | 7.8 | | Done |
| 4 | Add, edit, delete entries | Mobile + API | M | 4 | 7 | 12 | 7.3 | | Done (API tested; phone check open) |
| 5 | Repeating bills and Mark paid | Mobile + API | M | 3 | 5 | 8 | 5.2 | | Done |
| 6 | Local reminders | Mobile | M | 4 | 6 | 12 | 6.7 | | Not started |
| 7 | Home screen | Mobile + API | M | 4 | 5 | 9 | 5.5 | | Mostly: built; no test that totals match |
| 8 | Hebrew, Arabic, English and RTL | Mobile | M | 6 | 10 | 16 | 10.3 | | Partly: keys complete; no missing-key test; phone check open |
| 9 | Delete account; privacy and terms page | Mobile + API | S | 2 | 3 | 5 | 3.2 | | Done (lawyer review open) |
| | **Total** | | | | | | **59.5** | | |
| | **With 20% buffer** | | | | | | **≈ 71.4** | | |

### Status check, 23 Dec 2026
Checked against each task's "Done when" line in the code on `develop`; no hours were recorded, so "Actual" stays empty.
- **0:** the iPhone test found that iOS keeps at most 64 scheduled local notifications, so 1.0 needs a rolling window. Not yet done: 2 Android phones, the airplane, restart and do-not-disturb scenarios, and the entry in `docs/decisions.md`.
- **1-3:** done. CI runs the tests and migrates a fresh Postgres; `/health` answers 200 on Render; auth tests cover 5 wrong codes, expiry and another user's token.
- **4, 5:** done in the API with tests (agorot, bad input, the 31st falls back to the last day, one next bill only). Phone check of the entry form still open.
- **6:** not started: the app has no notification code yet. Next task in order.
- **7:** Home shows overdue, next 7 days, later, totals by category and "Nothing due"; no test checks the totals.
- **8:** he, ar and en have the same 308 keys and a language switch exists, but no test fails on a missing key and the three-language phone check is open.
- **9:** delete account and the public privacy, terms and accessibility pages are done with tests; the policy is still a draft waiting for a lawyer.
- Built beyond the 1.0 list (D38, D42): subscriptions, installments, budgets, savings goals, the Stitch screens, the contact form.

Order: 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9. Task 8 sets up translation files early (in task 1 or 3); the full translation pass is task 8.

## Definition of done (every task)
- Acceptance criteria below pass, on a real iPhone and a real Android phone where the task touches the app.
- Tests pass, including the cross-user test for every new endpoint.
- No UI text outside the translation files.
- Committed on `develop`; actual hours written in the table.

## 0. Reminder spike (biggest technical risk, RFC section 8)
Throwaway Expo app, not part of the product.
- Schedules 80 local notifications over two weeks, some repeating.
- Logs which ones appear, and when, on 1 iPhone and 2 Android phones from different makers.
- Scenarios: airplane mode, restart, do-not-disturb, app not opened for days.
- **Done when:** we know the per-OS limit on scheduled notifications and whether 1.0 needs a "rolling window" (only the next N reminders scheduled, refreshed on every app open). Result logged in `docs/decisions.md`.

## 1. Monorepo and deploy
- Follow `docs/setup.md`.
- **Done when:** `pnpm dev` runs api and Expo with no red errors; `GET /health` returns `ok` locally and on Render; the app opens in Expo Go; the repo is on GitHub with no `.env`.

## 2. Database
- Tables from `docs/db-schema.md`. First migration.
- **Done when:** migration runs on a clean database; seed script creates one test user with sample entries.

## 3. Sign-in (D34, D9)
- Email → 6-digit code by email → session token.
- Signup screen: email, "I am 18 or older" checkbox, "I accept the terms and privacy policy" checkbox with links. Both unticked by default and required.
- Consent stored with version and time.
- **Done when:** a new user signs up and signs in; wrong code 5 times blocks the code; an expired code is refused; another user's token cannot read this user's data.

## 4. Entries (S3, F1)
- One form for: bill, expense, income, debt I owe, money owed to me. Fields: name, amount, date (due date for bills and debts), category for expenses, repeat for bills.
- List, edit, delete.
- **Done when:** each type can be created, edited and deleted; amounts are stored in agorot; invalid input shows a message in the user's language.

## 5. Repeating bills and Mark paid (S7, S10, F4, F10)
- Repeat: none, weekly, monthly, yearly.
- Mark paid stores `paidAt`. A repeating bill then creates the next bill.
- Money owed to me: "Mark received".
- Follow-up 27 Dec 2026 (D59): paying ahead asks first. Actual: about 0.3 h.
- **Done when:** S10 and its edge case (due on the 31st) pass; a paid bill creates exactly one next bill.

## 6. Local reminders (S1, F3, D20/D29)
- Schedule notifications for each unpaid bill and debt: default 2 days before at 09:00 and on the due date at 09:00, Israel time.
- Cancel on paid, edit or delete; reschedule on every app open (as the spike decides).
- **Done when:** S1 and its edge case pass on both phones; no duplicate notification after editing a bill.

- **Status 23 Dec 2026:** built and covered by tests (D54). Open: the check on a real iPhone and a real Android phone.

## 7. Home (D10, partial)
- This month: total spent, total income, spending by category.
- Lists: overdue, due in the next 7 days, later. Each row has Mark paid.
- Empty state: "All clear for now. Payments show up here when their date is near.".
- **Done when:** totals match the entries; an overdue bill appears under Overdue.

## 8. Languages and RTL (D14, S9)
- Language picker; Hebrew default; Arabic and English complete.
- RTL for Hebrew and Arabic, LTR for English, including numbers, dates and the ₪ sign.
- **Done when:** every screen is checked in all three languages on one phone; no missing translation keys (test fails on a missing key).

## 9. Delete account and legal page (S8 partial, F9 partial)
- Delete account with a confirmation step; all user rows removed.
- Static page served by the api with privacy policy and terms (draft with the `israeli-legal-policies` skill; lawyer review before store submission).
- Data export: manual by email on request (D30).
- **Done when:** after deletion, the user's rows are gone and sign-in creates a new empty account; the page URL works for the store listings.

## 10. Clean-up after the audit (D60, 27 Dec 2026)
- Findings of the audit on 27 Dec: amounts, names, narrow screens, the Home remark, request limits, sign out everywhere, deletion page, icon.
- Done when: "1,200" and "١٬٢٠٠" are read as 1,200; nothing leaves the screen at 320 px in he, ar and en; too many sign-in requests from one address answer 429 once the server setting is on; "Sign out on all devices" ends every session of this person and nobody else's; `/delete-account` opens in Hebrew and English.
- Actual: about 0.6 h (work by the helpers, without the owner's time).

## 11. More answers from the assistant (D61, 27 Dec 2026)
- Done when: every suggested question works in he, ar and en; an unclear question is never answered with a guess; nothing is saved or sent.
- Known gap: a lone number is read as the amount, so "can I buy an iphone 15" is answered for ₪15. Follow-up: show the amount that was read inside the answer.
- Actual: about 0.4 h (work by the helpers, without the owner's time).

## 12. Weekly bills in the forecast (D62, 27 Dec 2026)
- Done when: "Left to spend" equals money in, minus money out, minus every payment listed in the forecast.
- Actual: about 0.2 h (work by the helpers).

## 13. Public website (D63, 28 Dec 2026)
- Done when: every page opens in he, ar and en with no sideways scroll at 320 px; nothing on it claims a bank connection, an AI service or a sale that does not exist; the server's legal pages did not change by one byte.
- Not part of it: publishing, a domain, Log in and Sign up (plan 3b).
- Actual: about 0.6 h (work by the helpers).

## 14. Server base for paid plans (D64, 28 Dec 2026)
- Done when: with sales off nothing changes for anyone; a repeated or late payment notice changes nothing wrongly; deleting an account never leaves a running charge; the server refuses to open sales while something is missing.
- Not part of it: a payment provider, buying in the app or on the website.
- Actual: about 0.4 h (work by the helpers).

## 15. The owner's answers of 28 Dec (D65)
- Done when: the rules file names the website, the AI service and paid plans; the price table shows everything that is free today as free.
- Actual: about 0.1 h (work by the helpers).

## 16. Positive wording (D66, 30 Dec 2026)
- Done when: empty screens, errors and assistant answers say what to do or what will appear, in he, ar and en, and every text is still true; warnings stay plain.
- Actual: about 0.2 h (work by the helpers).

## Later
Waiting for the owner (D60): an AI service (provider, consent, budget), a payment provider, publishing the website, Log in and Sign up on the website.
Not planned now: action cards, snooze, Apple and Google sign-in, email reminders, receipt and SMS scanning, bank connections.
