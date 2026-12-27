# The website (`apps/web`)

A public website in Hebrew, Arabic and English. Plain HTML and CSS built from TypeScript: no script in the browser, no form, no cookie, no file from another host. Nothing is published yet.

## See it on your computer

```
pnpm install
pnpm --filter "web..." build
pnpm --filter web preview      # http://127.0.0.1:4173
```

A build without settings is a preview: missing details show `[not set]`, every page has `noindex`, and `robots.txt` refuses everything.

## Settings

Read from the environment at build time. `apps/web/.env.example` lists the names; the build does not read `.env` files by itself. Every name must also be listed in `apps/web/turbo.json`, or Turbo hides it from the build.

| Setting | Rule |
| --- | --- |
| `SITE_ENV` | `preview` (default) or `production` |
| `SITE_URL` | https address without a path. Needed in production |
| `SITE_CONTACT_EMAIL` | Needed in production |
| `LEGAL_NAME`, `LEGAL_ID`, `LEGAL_ADDRESS`, `PRIVACY_EMAIL`, `LEGAL_EMAIL_PROVIDER`, `LEGAL_EFFECTIVE_DATE` | Needed in production. The same values as the server |
| `TERMS_VERSION`, `PRIVACY_VERSION` | Needed in production, not `dev`. The same values as the server |
| `SITE_APP_STORE_URL` | Optional. Starts with `https://apps.apple.com/` |
| `SITE_PLAY_URL` | Optional. Starts with `https://play.google.com/store/apps/details?id=` |
| `SITE_SALES` | `off` (default) or `on` |
| `SITE_CHECKOUT_URL`, `SITE_CANCEL_URL`, `SITE_PHONE` | Needed when sales are on. Addresses are https only |

A missing or wrong setting stops the build and names every problem. Values are never printed. Without a store link the site says "coming soon".

## Where things are

- Texts: `apps/web/src/i18n/{he,ar,en}.json`. The tests keep the three files in step and guard the claims (banks, artificial intelligence, promises we do not make).
- Legal texts: `packages/shared/src/legal/`, shared with the server's pages. A change there changes both.
- Prices and the plan table: `packages/shared/src/pricing.ts`, shared with the server; `apps/web/src/pricing.ts` only formats them. Colours: `apps/web/src/tokens.ts`. Styles: `apps/web/src/styles/site.css`.

## Change a price

Change `PRO_PRICES` in `packages/shared/src/pricing.ts` (whole agorot). The monthly equivalent and the saving are calculated. Update the expected amounts in `apps/web/test/site.test.ts` and `apps/api/test/pricing.test.ts`, run `pnpm test`, and look at the Home, Pricing and Questions pages. Sharing pictures show no price.

A row marked `undecided` keeps sales closed: the build refuses `SITE_SALES=on` until the exact limits are decided and the mark is removed.

## Publish later (Render static site)

Publishing needs the owner's yes. `render.yaml` does not contain the website.

- Build command: `corepack enable && pnpm install --frozen-lockfile && pnpm --filter "web..." build`
- Publish folder: `apps/web/dist`
- Environment: the settings above
- Redirect `/` to `/he/`
- Auto-deploy: off
- After publishing: open an address that does not exist and check that the 404 page appears with status 404

Headers to set at the host (the preview server sends the same ones, see `apps/web/src/security.ts`):

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

Files under `/assets/`, `/img/` and `/icons/` carry a hash in the name and can be cached for a long time.

## How the pictures were made

The scripts are not in the repository.

- App pictures (`apps/web/public/img/{lang}-{screen}-{light|dark}.webp`): a web build of the app, made from a copy of `apps/mobile` in a temporary folder, against a demo server with an in-memory database. Theme Sage, window 390x844 at double size, saved as WebP 640 pixels wide, at most 60 KB each. The clock shows 13 January 2027.
- Invented data only, names in the page's language: salary 12,400 on the 1st; rent 4,200 and internet 99 paid; music 23.90 (before that 19.90); electricity 342 on the 15th; washing machine 250, payment 4 of 10; phone 59; cloud storage 12.90; Dani owes 250; groceries, bus and restaurant spending from 1 December; limits for groceries, eating out and transport; the goal "Holiday", 6,400 of 10,000. No real brand or person.
- Retake them when the app's screens change.
- Sharing pictures (`og-{lang}.png`, 1200x630): the calendar of the Home page with the mark, name and headline.
- Icons: drawn from the shapes of the app icon.

## Before publishing

- [ ] Domain chosen.
- [ ] Business details and contact email set.
- [ ] A lawyer has read the site and the legal texts.
- [ ] The same `LEGAL_*` values and versions as the server.
- [ ] The accessibility statement is corrected first.
- [ ] With text at 200% on a phone, long words break in the middle and the header takes much of the screen: fix it, or name it in the accessibility text.
- [ ] The privacy policy mentions contact-form messages (D50). The lawyer checks whether new consent is needed.
- [ ] Checked with a real screen reader.
- [ ] An Arabic reader has read the Arabic pages.
- [ ] The owner and the accountant confirm the prices and the words "VAT included".
- [ ] The owner decides the exact number of AI questions in each plan (what is free today stays free, D65).

## Before sales on

See [sales-opening.md](sales-opening.md): the list, and the order of switching (server first, website second).
