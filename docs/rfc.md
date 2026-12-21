# RFC: Money Memory, architecture for version 1

- **Status:** draft for discussion
- **Based on:** PRD v7, Wireframes v2, the interactive prototype, CTO meeting decisions (D13 to D22)
- **Author:** Claude as CTO, for the founder's approval
- **Date:** 18 November 2026

> This document describes **what** the system does and **how the parts talk to each other**. Programming languages, libraries and vendors will be chosen in the Design Doc. Prices and data that were not provided appear as open questions, not as numbers.

---

## 1. Background

People in Israel lose money and peace of mind because their obligations are scattered: income, expenses, debts, money owed to them, bills and subscriptions. Money Memory is a mobile app (iOS and Android) whose goals are:

1. Know where the money goes and track spending.
2. Plan spending with a budget per category.
3. Save toward a goal.
4. Never miss a payment.

The app turns all of these into **live actions**: cards on the home screen, each with one button that performs the action.

**Constraints that were set:**
- One developer (the founder, with Claude and Cursor). (D13)
- Three languages already in version 1: Hebrew, Arabic and English, with RTL. (D14)
- Release in two stages. (D15)
- The financial data may count as "data of special sensitivity" under Amendment 13. (O5, for a lawyer to check)
- The main success metric: fewer missed payments. A payment counts as "missed" when the bill's due date has passed and the user did not mark it as paid.

## 2. Goals

**Stage 1:**
- Manual tracking of all entry types: bill, expense, income, I owe, owed to me, subscription.
- Repeating bills: weekly, monthly, yearly.
- Reliable reminders before the due date. Default: two days before at 09:00 and again on the due date, with no duplicates.
- A monthly budget per category, a savings goal, and action cards on the home screen.
- Rule-based saving tips, from the user's own data.
- A three-language interface with full RTL.
- Data export and account deletion.
- Measuring the main metric without storing names or amounts in measurement events.

**Stage 2:**
- Receipt scanning and reading a pasted bank SMS. Only the merchant name, the amount and the date are kept. The image and the SMS text are deleted right after reading.
- A read-only AI assistant that answers only from the user's own data.
- A paid plan through the app stores, with a monthly AI usage limit on the free plan.

**Quality goals:**
- No user can see another user's data, and this is enforced on the server side.
- Screens load within about two seconds. This is a provisional target to be checked after beta.
- An AI answer starts within about five seconds. Also provisional.

## 3. Non-goals (version 1)

- Automatic connection to a bank or credit card (Open Banking).
- Making payments or moving money. "Transfer to goal" only updates a number in the app.
- Shared accounts, couples, businesses and freelancers.
- Multiple currencies. Version 1 is in shekels only.
- Reminders over WhatsApp or SMS.
- Investment advice or AI-generated saving recommendations.
- An AI assistant that changes data.
- Full offline work. Only reading works without a connection.
- A web app.
- Users under 18.

## 4. The proposed solution

### 4.1 The big parts

| # | Component | Responsibility | Stage |
| --- | --- | --- | --- |
| A | **Mobile app** | Three-language interface; screens: Home, Plan, Add, Ask AI, Account; computing the action cards; keeping a last copy for offline reading | 1 |
| B | **Local reminder scheduler** (on the phone) | Schedules a local notification for each open bill; cancels it when the bill is marked paid or postponed | 1 |
| C | **Identity service** | Signup and sign-in (email, Apple, Google); 18+ age confirmation; recording consent to the terms (clickwrap) | 1 |
| D | **Data store** | Entries, budgets, goals, consents; an access rule on every row: only the owner reads and writes | 1 |
| E | **App server** (small) | Scheduled jobs: email reminders, creating the next bill of a repeating bill; export and deletion; receiving measurement events | 1 |
| F | **Email provider** | Sends one reminder per due date, with an unsubscribe link | 1 |
| G | **AI gateway** (part of E) | The only thing that talks to the AI provider; adds only the signed-in user's data; enforces the monthly limit; filters and validates answers | 2 |
| H | **AI provider** (one, behind an interface) | Reading a receipt image; answering questions | 2 |
| I | **Billing through the stores** | Monthly or yearly subscription; the server receives subscription-change notices from the store | 2 |
| J | **Event log** (part of D) | Events like "bill created", "marked paid", "due date passed"; no names and no amounts | 1 |

### 4.2 How the parts talk to each other

```
            ┌──────────────── Phone ────────────────┐
            │  A app  ──►  B local reminders        │
            │      │   ▲  last copy for reading     │
            └──────┼───┼────────────────────────────┘
                   │   │  (encrypted connection, with the user's token)
        ┌──────────┼───┼───────────────────────────────┐
        │   C identity┘ │                               │
        │   D data ◄────┘  (rule: owner only)           │
        │      ▲                                        │
        │   E server ──► F email                        │
        │      ├──► G AI gateway ──► H AI provider (stage 2) │
        │      └──◄ I store notices            (stage 2)  │
        └───────────────────────────────────────────────┘
```

**Flow 1: adding a bill**
1. A sends the entry to D with the user's token, and D checks that the user is the owner.
2. A asks B to schedule local notifications at the reminder times.
3. E adds the bill to the list of scheduled emails.
4. J records "bill created".

**Flow 2: a reminder is due**
1. B shows the notification on the phone. This works without internet too.
2. E sends exactly one email. It records in a send log a unique key made of the bill, the due date and the channel, so even a duplicate run of the job won't send a second email.

**Flow 3: "Paid"**
1. A updates D and cancels the notifications in B.
2. If the bill repeats, the next bill is created and its reminders are scheduled.
3. E cancels the emails that have not been sent yet.
4. J records "marked paid".

**Flow 4: action cards**
- A computes the cards from the local data: an upcoming payment, a category that reached 80% of its budget, a transfer to the goal, a tip about subscriptions.
- The rules are simple and fixed, so no server and no AI are needed.

**Flow 5: a question to the AI (stage 2)**
1. A sends the question to G.
2. G checks the monthly limit and pulls from D only the signed-in user's data, in a reduced form.
3. G sends the data to H with an instruction to answer only from this data and to state the period.
4. G validates the answer (format, no links or commands) and returns it to A.
5. G cannot write to D.

**Flow 6: receipt scanning (stage 2)**
1. A sends the image to G.
2. G passes it to H and gets back a merchant name, an amount and a date.
3. The image is deleted immediately and is not stored anywhere.
4. A shows the fields for review. Nothing is saved until the user confirms.

**Flow 7: subscription (stage 2)**
1. The purchase happens in the store.
2. The store notifies E, and E updates the plan status in D.
3. A "Cancel" button in the app opens the store's cancellation page.

### 4.3 Big decisions and alternatives

For each decision, the recommended one is marked (✅).

**Decision 1: where the data is stored**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ A managed server with an access rule on every row, and a read copy on the phone | Backup; email is possible; the assistant can reach the data; security is built in by the vendor | The sensitive data is in the cloud; needs a processing agreement and storage location; adds a vendor |
| All data only on the phone | Most private; no server to maintain | No email and no moving between devices; if the phone is lost, the data is lost; AI is harder |
| A server I write and maintain myself | Full control | A lot of security work for one developer; risk of permission mistakes |

**Decision 2: how reminders are sent**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ A local notification on the phone and email from the server | Works without internet; doesn't depend on the server's queue; email reaches people who turned notifications off | Two channels to keep in sync; hard to measure whether a local notification was shown; operating systems limit the number of scheduled notifications (to check) |
| Push notifications and email, both from the server | One source of truth; easy to measure | No internet, no reminder; needs reliable scheduled jobs; sometimes arrives late |
| Push notifications only | Simplest | Someone who turned notifications off gets nothing |

**Decision 3: how the app talks to the AI (stage 2)**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ Through a gateway on the server | The key isn't on the phone; a limit can be enforced, only the user's data added and answers validated (per OWASP LLM) | Another component; another network hop |
| Directly from the app to the provider | Less code | The key is exposed; no cost control and no filtering; not acceptable for security |

**Decision 4: one AI provider or two**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ One provider behind an interface | Tests in three languages once; one processing agreement | Depends on one provider, but it can be swapped later |
| Two providers from day one | Flexibility during an outage or a price change | Double testing; two agreements; more code |

**Decision 5: receipt scanning (stage 2)**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ The AI provider's vision model, with a monthly limit | Accurate in Hebrew; quick to build | A cost per scan (unknown); the image goes to an outside provider |
| Text recognition on the phone | Private; cheap | Weaker in Hebrew; needs many rules to find the amount and date |
| No scanning | Zero cost and zero risk | Tedious data entry, which undermines assumption A1 |

**Decision 6: working offline**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ Read-only: the last copy and the local reminders work | Simple; no conflicts between updates | No adding an entry without internet |
| Full offline work and sync | Better experience | Resolving update conflicts, one of the hardest things for a solo developer |
| Always online | Simplest | Without internet the app is empty |

**Decision 7: billing (stage 2)**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ Billing through the stores, and a button that opens the store's cancellation page | Fits the store rules (check the current rules); the store handles payment | A store commission; cancellation doesn't happen "inside" the app, so a lawyer needs to confirm it against the Consumer Protection Law |
| Payment on an outside website | No store commission; full control of cancellation | The store rules are complex and change; risk of the app being rejected |
| No payment in version 1 | Simplest | No revenue and no test of willingness to pay |

**Decision 8: three languages**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ (chosen by the founder) Three languages, with all texts in translation files from day one | A wider audience from launch | Every text times three; AI tests in three languages; needs an Arabic reviewer |
| Hebrew only, with RTL and translation infrastructure ready | Faster launch | Arabic and English come later |

**Decision 9: measurement**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ Events in our own store, with no names and no amounts | No extra data processor; private | Reports have to be built ourselves |
| An outside analytics tool | Ready-made dashboards | Another vendor; needs separate consent and a privacy policy update |

**Decision 10: where the action cards are computed**

| Alternative | Gains | Losses |
| --- | --- | --- |
| ✅ On the phone, by fixed rules | Instant; works offline; no cost | Changing the rules needs an app update |
| On the server | Rules can change without releasing a version | Needs a connection; more logic on the server |

### 4.4 Security and privacy (summary)

- **Encryption:** in transit and at rest.
- **Data access:** an access rule on every row, and automated tests that try to read another user's data.
- **Data minimization:**
  - No names or amounts in the event log or the logs.
  - Receipts and SMS are deleted after reading.
- **AI:** read-only, no secrets in the instructions, validation of every answer, and a usage limit (OWASP Top 10 for LLM 2025).
- **Consents:**
  - Terms and privacy (clickwrap with the version recorded).
  - Marketing in a separate box that is not pre-ticked (section 30A).
  - Subscription renewal with explicit consent and a reminder before every renewal.
- **User rights:** export and deletion of all data. Deleting an account with an active subscription warns that the subscription will be cancelled too.

## 5. Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| **Unreliable reminders**: OS limits on scheduled notifications, battery saving, a user who turned notifications off | Hurts the core promise and the main metric | Two channels; rescheduling on every app open; an early test (section 8) |
| **Load on one developer**: three languages and stage 2 with AI | Launch is delayed | Two stages; stage 2 starts only after stage 1 is stable |
| **Data leaking between users** | Severe harm; fines under Amendment 13 | Vendor access rules; automated permission tests; a penetration test before launch |
| **AI mistakes** (stage 2): a wrong amount from a receipt, an answer that sounds like advice | Loss of trust; legal exposure | Confirmation before every save; approved wording; tests on a fixed question set in three languages |
| **Unknown AI cost** (stage 2) | The free plan loses money | A monthly limit; measuring in beta before setting prices |
| **Cancelling through the store vs. the Consumer Protection Law** (stage 2) | A class action (as in the automatic-renewal cases) | A lawyer's review before launching payment |
| **Data of special sensitivity** | Higher security requirements, and maybe a privacy protection officer | A lawyer's review (O5); data minimization |
| **The user doesn't mark "Paid"** | The main metric is inaccurate | A prominent action card; a "Paid" button straight from the notification, if the OS allows it (to check) |
| **Arabic translation quality** | Lack of trust among Arabic speakers | An Arabic-speaking reviewer before launch |

## 6. Open questions

1. **OKRs:** not written yet. What is the goal for the first 3 months, and what are the 3 key results?
2. **Prices:** what do the monthly and yearly plans cost, and how big is the monthly AI limit on the free plan?
3. **AI costs:** what does one scan and one question cost? To be measured in beta.
4. **Vendors:** who is the managed server provider, the AI provider and the email provider, and in which geographic region will the data be stored? To be decided in the Design Doc.
5. **Data sensitivity:** is the financial data "data of special sensitivity", and is a privacy protection officer required? (O5, lawyer)
6. **Cancellation:** does cancelling through the store's page meet the cancellation duties of the Consumer Protection Law? (lawyer)
7. **Store rules:** what are Apple's and Google's current rules for billing digital subscriptions and for links to outside payment?
8. **Notification limit:** how many local notifications can be scheduled on each OS, and what do we do when there are more bills?
9. **Translation:** who translates and reviews the Arabic?
10. **Saving tips:** does the wording of the tips need legal approval so it isn't considered financial advice?

## 7. What's next

- The founder approves the RFC.
- Write a Design Doc: choose languages, vendors, data structure and API.
- Update the PRD to version 8: new wording for story S5 (cancelling through the store) and a stage 1 or stage 2 mark on every requirement.

## 8. The biggest technical risk, and how to test it cheaply

**The risk:** reminders that don't arrive on time, or arrive twice.

This is the product's core promise and the basis of the main metric, and it depends on things outside our control:
- Every operating system limits how many local notifications an app can schedule (the exact number needs checking in the current documentation).
- Some Android manufacturers stop apps to save battery.
- "Do not disturb" mode and users who turn notifications off.
- Two channels (local notification and email) that may collide and send duplicates.

Most of the AI and budgets can be fixed after launch. A reminder that didn't arrive breaks trust on day one.

**The cheapest test (about a week, without building the product):**
1. **A small test app** with no design that schedules **more** local notifications than the expected limit, for example 80 reminders over two weeks, some of them repeating.
2. **Testing on real devices:** one iPhone and 2 Android devices from different manufacturers, including one known to be aggressive about battery saving.
3. **Scenarios:** phone in airplane mode, after a restart, in "do not disturb" mode, and an app that hasn't been opened for several days.
4. **Recording** every notification that was or wasn't shown, and at what time.
5. **In parallel:** one server script that sends email from a send log with a unique key. Run it twice on purpose and check that only one email was sent.

**What we learn:** whether local notifications are enough; whether rescheduling on every open is needed (a "rolling window" of only the upcoming reminders); and whether push should move to the server. All of this is learned before any product code is written.

---

## Appendix: decisions after the RFC (18 November 2026)

The RFC was written before the stack and the MVP line were chosen. What changed since (details in `docs/decisions.md`):

- **Stack (D23):** Expo, Express + TypeScript, PostgreSQL + Prisma, Zod, hosting on Render. Instead of a managed server (the recommended alternative in decision 1), data isolation is done in code: every query is filtered by `userId`, and every endpoint has a test that tries to read another user's data.
- **Version 1.0 (D26, D32):** only the Must tasks, within a 72-hour budget, in three languages.
- **Sign-in (D34):** email and a one-time code. An email provider is used only to send codes.
- **Reminders (D29):** in version 1.0, only local notifications on the phone. Email, Redis and BullMQ move to version 1.1.
- **No website (D30, D33):** a static privacy and terms page served by the server.
- **Components not built in version 1.0:** F (email), G and H (AI), I (billing), J (event log). The main metric is computed from the bill rows (D31).
- **The biggest risk (section 8)** is tested first, in task 0 (D35).
