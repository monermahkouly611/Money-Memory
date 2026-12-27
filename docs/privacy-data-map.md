# Privacy data map (Meeting 18)

Status: draft of 2 Dec 2026 (updated for D42). Source of truth for the privacy policy drafts (`privacy-policy.he.md`, `privacy-policy.en.md`). Update this file in the same change whenever a field, table, provider or log changes.

Law in view: Israel's Privacy Protection Law 1981 as amended by Amendment 13 (in force since 14 Aug 2025), the Data Security Regulations 2017, and the Spam Law (not relevant now: no marketing messages, see CLAUDE.md "Never").

## 1. What we hold, where, why, for how long

| # | Data | Where it is stored | Why we need it | Required to use the app? | Kept for | Deleted by |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Email address | `User.email`, `LoginCode.email` | Sign-in, one account per person | Yes. Without it there is no account | Until the account is deleted | Delete account (`DELETE /v1/me`) |
| 2 | UI language (he, ar, en) | `User.locale` | Show the app in the person's language | Chosen in the app | Until the account is deleted | Delete account |
| 3 | 18+ confirmation (time only) | `User.ageConfirmedAt` | The app is for adults only | Yes | Until the account is deleted | Delete account |
| 4 | Consent record: terms, privacy and separate financial-data consent, version, time | `Consent` | Proof of consent | Yes | Until the account is deleted | Delete account (cascade) |
| 5 | One-time sign-in code, stored as a hash, never in plain text | `LoginCode` | Prove the email is the person's | Yes | 10 minutes valid; rows removed after 24 hours | Cleanup on each code request; also removed on delete account |
| 6 | Session token, stored as a hash | `Session` | Keep the person signed in (30 days) | Yes | 30 days, then removed | Sign out, sign out on all devices, delete account, cleanup |
| 7 | Bills, debts, money owed: name the person types, amount (agorot), due date, repeat, paid time | `Obligation` | The product itself | Entering them is the person's choice | Until the person deletes them or the account | Delete entry, delete account |
| 8 | Income and spending: name the person types, amount, date, category | `Transaction` | The product itself | The person's choice | Same | Same |
| 7b | Subscriptions (a bill that repeats and can be cancelled) and installment plans: same fields as row 7 plus cancelled time, payment number and total | `Obligation` | Subscriptions and debts screens | The person's choice | Until the person deletes them or the account | Delete entry, delete account |
| 8b | Monthly category limits and savings goals: category, amount, goal name, amount saved, target date | `Budget`, `SavingsGoal` | Plan screen | The person's choice | Until deleted or the account is deleted | Delete limit or goal, delete account |
| 8c | Contact-form message the person writes, sent with their account email as reply-to (D50) | Not stored by us. Passed once to the email provider, then lands in the owner's inbox (`CONTACT_TO`) | Answer the person's question | No. Only if the person chooses to write | Not kept in the app. In the owner's inbox until the owner deletes it [TO CONFIRM retention rule for the inbox] | The owner deletes the email |
| 9 | Server request log: method, route pattern, status code, duration | Render log stream | Find faults | Automatic | [TO CONFIRM] Render's log retention for the plan | Expires with the host |
| 10 | Network address of the request | Render platform (host, outside our code). Our code also uses it to limit requests on the sign-in and contact routes, as a keyed hash in memory. It is never stored or logged. Off while `TRUST_PROXY_HOPS` is empty | Hosting and abuse protection | Automatic | [TO CONFIRM] set by Render. Our hash: about 15 minutes | Expires with the host. Our hash is removed after its window or at a restart |
| 11 | Website visit (`apps/web`, not published yet): network address, time and page of each visit | The website host's logs, outside our code. The website has no cookies, scripts, forms or analytics | Sending the pages; abuse protection by the host | Automatic when a page is opened | [TO CONFIRM] the host's log retention | Expires with the host |
| 12 | Mail a person writes to the website's contact address or the privacy address: their address and message | The owner's mailbox | Answer the person | No. Only if the person chooses to write | Until the owner deletes it [TO CONFIRM retention rule for the mailbox] | The owner deletes the email |
| 13 | Paid plan: that a person has Pro, billing period, price, payment provider and its number for the standing order, state, paid-until date, cancelled or not. **Empty: sales are closed and no provider is connected** | `Membership` | Give the person what they paid for, and stop the charges on deletion | Only for someone who buys | Until the account is deleted. [TO CONFIRM accountant: bookkeeping records that must be kept longer] | Delete account (stops the renewal first, then cascade) |
| 14 | Payment events: kind (payment, failed charge, refund, change), amount, time, the provider's event number. No card data, name, phone or raw notice. **Empty: sales are closed** | `PaymentEvent` | Payment history; never apply one notice twice | Only for someone who buys | Same as row 13 | Delete account (cascade) |

Not collected in version 1.0: phone number, name, address, ID number, location, contacts, photos, receipts, SMS, bank connections, device identifiers, advertising identifiers, analytics events, crash reports.

## 2. Which data needs extra care

- **Spending, income, debts and the names the person types** are personal financial data. Amendment 13 lists some financial data as "data of special sensitivity". We treat all of rows 7, 7b, 8 and 8b that way: access only by the signed-in owner, filtered by `userId` in every query, tested with another user's data returning 404.
- Rows 13 and 14 (paid plan and payments, empty while sales are closed) get the same care: only the signed-in owner reads them, filtered by `userId`. The one place without a signed-in person is a payment notice, which takes the user only from a proven notice. The provider's numbers are never sent to the app.
- Free-text names can contain anything (for example "Dr. Cohen loan"). The log never contains them. Keep it that way.
- No AI processing, no profiling, no automated decisions, no sale of data.

## 3. Who else touches the data (processors)

| Provider | What it does | Data it sees | Where | Status |
| --- | --- | --- | --- | --- |
| Render | Hosts the API and the PostgreSQL database | Everything in section 1, since it runs the server and database | Frankfurt, Germany (EU) | In use. Free plan, development environment |
| Email provider (Resend or Google Gmail API, chosen by `EMAIL_TRANSPORT`) | Sends the sign-in code and contact-form messages (D50) | Email address and the code in the message; for the contact form, the message text and the account email | Provider's region, probably the United States | [TO CONFIRM] provider not chosen yet. Not needed while the dev code is on |
| Website host (planned: a Render static site) | Serves the public website | Row 11. No data from the app or the database | [TO CONFIRM] content delivery network, many countries | Not in use. The website is not published |
| Expo / Apple / Google | Delivering the app | Nothing from the database. Store accounts belong to the app publisher | Various | Not in use yet for the public. Expo Go is a developer tool |

A written processing agreement is needed with Render and with the email provider before real users sign up [TO CONFIRM with counsel].

## 4. Transfers outside Israel

- Database and server: Germany (EEA). Israel treats the EEA as an adequate destination under the Transfer of Data Abroad Regulations 2001 [TO CONFIRM with counsel].
- Email provider (if outside the EEA): disclose it, and check the contract commits the provider to keep the data protected and not to use it for itself.

## 5. Rights and how we meet them

| Right | How it works today | Gap |
| --- | --- | --- |
| See my data | Visible in the app (entries). Email and language in `GET /v1/me` | No export button. Version 1.0 plan: the owner sends an export by email on request (concierge, decisions D32) |
| Correct my data | Edit entries in the app. Language can change | Email cannot be changed (new email = new account) |
| Delete my data | `DELETE /v1/me` deletes the user and, by cascade, consents, sessions, bills and spending. It now also deletes sign-in codes for that email. A paid plan (none today) is cancelled at the provider first; if that fails nothing is deleted and the manual steps in `docs/sales-opening.md` apply | No Delete account button in the app yet. Add in the Settings screen |
| Withdraw consent | Delete account | None |
| Complain | Privacy Protection Authority (policy lists it) | None |

Response time promised in the policy: 30 days.

## 6. Security measures (Data Security Regulations 2017, basic level)

- Sign-in without passwords. Codes: 6 digits, hashed, 10 minutes, single use, 5 attempts (also when guesses arrive at the same moment), 5 codes per hour per email. The fixed test code cannot run on Render (D57).
- Session tokens are random and stored only as hashes.
- Limits per network address every 15 minutes: 20 code requests, 40 code checks, 20 sign-ups, 20 contact messages. Counted in the memory of one server, under a keyed hash with a key made at start. On only when `TRUST_PROXY_HOPS` is set.
- "Sign out on all devices" ends every session of the signed-in user (`POST /v1/auth/logout-all`).
- HTTPS everywhere (Render). Security headers set on every API answer.
- Every query on user data filters by the signed-in user. Cross-user tests expect 404.
- On the phone (secure storage): session token, language, theme, reminder settings, and short hashes of dismissed insights. Scheduled reminders hold the name and amount only if the person switched that on. Nothing here is sent to the server; sign out removes the token and the reminders.
- Logs contain no amounts, names, emails, codes or tokens (tested).
- Secrets only in environment variables, never in code.
- Database backups and access rules: [TO CONFIRM], free plan has no backups. Upgrade before real users.
- Breach handling: a short written procedure is still to be written (who is told, when, how). Needed before launch.

## 7. Open items before real users

1. Choose the email provider and sign the processing terms.
2. Add the Delete account button in the app (and the export request).
3. Fill in the controller details in the policy (legal name, ID number, address, email).
4. Counsel reviews the policy and terms. Decide whether a privacy officer must be appointed (probably not at this size) and name a privacy contact anyway.
5. Move off free hosting: no database backups and the free database expires.
6. Write the breach procedure.
7. Check whether registration or notification duties apply to the PPA at the current size.
8. The public privacy policy does not mention network addresses. Before the limits per address are switched on for real users it needs a sentence about them, with the owner's yes and the lawyer's review.
9. Before sales open: the privacy policy and the `/delete-account` page must describe the payment data (rows 13 and 14), what the payment provider keeps, and that deletion can wait for the provider. Needs the owner's yes and the lawyer's review. Add the provider to section 3.
