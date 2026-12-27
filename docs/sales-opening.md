# Opening sales of the paid plan

Sales are closed. The server holds a paid plan (tables, access rules, event handling, `GET /v1/membership`), but no payment provider is connected and nothing is locked. Plan: ARCH-20261227-subscriptions-foundation.

Two switches exist, both off:

- Server: `SALES_OPEN=true`. The server refuses to start with it while no provider is connected or a feature in `packages/shared/src/pricing.ts` is `undecided`, and names every reason.
- Website: `SITE_SALES=on`. The build refuses it while a feature is `undecided` or the checkout, cancel and phone settings are missing.

## Before sales on

From the law notes in the repository and the research notes. **A lawyer must confirm all of it.**

1. A clear cancel link on the website's home page to a form that works; the notice carries a name and ID number (section 14ט). Cancelling in the app or on the site is as easy as joining.
2. Cancelling an ongoing subscription at any time; no charge after 3 business days (13ד). The server's `ending` state keeps access to the paid date. Lawyer: must unused yearly months be paid back?
3. 14 days to regret; fee at most 5% or ₪100, the lower; money back within 14 days (14ה).
4. Before paying: business name, number, address, phone, full price with VAT, period, automatic renewal, how to cancel. After: the same in writing (14ג). An exempt dealer (osek patur) does not charge VAT, so "VAT included" would then be wrong.
5. Yearly plan: notice before renewal, and consent to renew. Price rises: notice before. Lawyer: which rule applies and how many days.
6. New Terms. Today they say the app is free and promise to ask for acceptance again. **There is no screen or route for accepting new terms; it must be built first.**
7. Privacy policy and the `/delete-account` page: the payment data we hold, what the payment provider keeps, and that deleting an account can wait for the provider. Needs the owner's yes and the lawyer's review. Update `docs/privacy-data-map.md` in the same change, with the new processor.
8. Invoices or receipts by the provider or the accountant. Accountant: what must be kept after an account is deleted. The tax document stays there, not in our database.
9. **Apple:** a plan bought on the website may work in the iPhone app only if the app also sells it as an Apple purchase (3.1.3(b)). Outside the US store, no button or link to other payment without a special permission. A restore button. Before deleting an account: say that Apple keeps charging and link to its cancel page; deleting at once must stay possible.
10. **Google:** an app may be sign-in only and use a plan bought elsewhere, but without a direct payment link inside. Selling inside needs Google's billing. Fee and rules for Israel are not confirmed.
11. The app shows the price the store returns, not our list. Check that Apple and Google can charge ₪24.90 and ₪199, and settle how purchases in other currencies are handled: the server refuses every currency except ILS.
12. Never lock what a person already entered: seeing, exporting and deleting it stay free in every plan.
13. Exact limits for every plan, and no feature left `undecided`. Before sales open, re-read `pricing.freeFor`; once a Pro-only feature exists, "Everything the app does today" is false.
14. A working payment provider, tested in its test mode: how to prove a notice, how to ask about a standing order, how to stop it. A working checkout page and cancellation page.
15. In the app: the upgrade button, "Your plan", restore, the warning before deleting, payments in the export.

## Order of switching

- **Opening:** the server first (`SALES_OPEN=true`, check `GET /v1/membership` and a test purchase), the website second (`SITE_SALES=on`).
- **Closing:** the other way round: the website first, then the server. With `SALES_OPEN=false` every existing feature is open to everyone again. Closing sales does not stop existing standing orders.

## When a person cannot delete their account

Deleting an account stops the standing order at the provider first. If that fails the server answers 502 `cancel_failed`, deletes nothing and logs `stopping a renewal failed` (no name or number). This also happens when the membership belongs to a provider that is no longer connected. **Nobody may stay impossible to delete.** If a person reports it, or a second try keeps failing:

1. Make sure the request comes from the account's own email address.
2. In the database, find the person's memberships (`provider`, `providerRef`).
3. Cancel each standing order at the provider itself (its management screen or its support) and get its confirmation. If the provider no longer exists, have the bank or card company of the business confirm that no further charge can be made.
4. Only then mark it as cancelled:
   ```sql
   UPDATE "Membership" SET "cancelAtPeriodEnd" = true
   WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '<email>') AND "provider" = '<provider>' AND "providerRef" = '<providerRef>';
   ```
5. Ask the person to delete the account again; it now goes through without a call to the provider. If they cannot sign in, delete it for them:
   ```sql
   BEGIN;
   DELETE FROM "LoginCode" WHERE "email" = '<email>';
   DELETE FROM "User" WHERE "email" = '<email>';
   COMMIT;
   ```
6. Tell the person it is done, and what the provider still keeps.

These steps write to the live database, so only the owner runs them or says yes to them.

## Before connecting the first provider

Found in the check of 28 Dec 2026. Settle each one in the plan for that provider.

- A log line `a payment notice was not stored` means that money may have moved and nothing was recorded. A person must look at it on the same day.
- A refunded plan that was not cancelled shows "does not renew", while account deletion treats it as possibly still charging. Decide by what the provider really does after a refund.
- An event number seen before under a different standing order counts as repeated and leaves no log line. Write the same fixed line in that case.
- Someone whose notices were all refused has no membership row. If they delete the account, the charge stops only when the next notice arrives, so one more charge is possible.
