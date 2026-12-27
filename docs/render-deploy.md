# Deploy to Render (development environment)

## 1. First time, from the project folder in a Windows terminal
```
corepack enable
pnpm install
pnpm test
pnpm --filter api build
git add -A
git commit -m "chore: monorepo skeleton and Render blueprint"
git branch -M develop
git remote add origin https://github.com/<YOUR_USER>/money-memory.git
git push -u origin develop
git push origin develop:staging develop:main
```
Check on GitHub that `.env` is not in the repo. Keep `pnpm-lock.yaml` committed: Render and CI install exactly the versions in it.

## 2. Render
1. Render dashboard -> New -> Blueprint -> pick the GitHub repo, branch `develop`.
2. Render reads `render.yaml` and creates `money-memory-api-dev` and `money-memory-db-dev` (Frankfurt).
3. Fill the two `sync: false` variables: `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM` (can stay empty until Task 3).
4. Open `https://<service>.onrender.com/health`: it must show `ok`.
5. Mobile: set `EXPO_PUBLIC_API_URL` to that URL.

## 3. Before the first deploy after D57
1. On the API service, Environment: delete `ALLOW_DEV_CODE`. The server refuses to start on Render while it is `true`.
2. Set `EMAIL_TRANSPORT` (`gmail` or `resend`) and `EMAIL_FROM`, so real sign-in codes are sent.
3. In Settings, change the build command from `--no-frozen-lockfile` to `--frozen-lockfile`, like `render.yaml`.
4. Deploy by hand, then sign in once with a real code.

## 4. Later
- Task 2: add the first Prisma migration, then add `pnpm --filter api migrate:deploy` before `start`
  (paid instances: use `preDeployCommand`).
- Before real users: paid web service and paid Postgres; add staging (branch `staging`) and production (branch `main`)
  as separate services with separate databases.

## Legal details (needed for /privacy, /terms, /accessibility)
Set these in Render: Environment, on the API service. They are public, printed on the pages. Never commit real values.
`LEGAL_NAME`, `LEGAL_ID`, `LEGAL_ADDRESS`, `PRIVACY_EMAIL`, `LEGAL_EMAIL_PROVIDER`, `LEGAL_EFFECTIVE_DATE` (YYYY-MM-DD).
While one is empty the page shows `[not set]` in its place. With `APP_ENV=production` the server refuses to start until all six are filled.
Change `TERMS_VERSION` or `PRIVACY_VERSION` whenever the text changes in a way that needs new consent.

## Limits per network address (`TRUST_PROXY_HOPS`)
The server limits the sign-in and contact routes per caller address. It needs to know how many proxies stand in front
of it on Render. While `TRUST_PROXY_HOPS` is empty the limits are off.

Before the limits are switched on for real users, the privacy policy needs a sentence about this use of network
addresses, with the owner's yes and the lawyer's review.

Finding the number, with PowerShell (replace `<service>`):
```
1..21 | ForEach-Object { curl.exe -s -o NUL -w "%{http_code}`n" -X POST https://<service>.onrender.com/v1/auth/request-code -H "Content-Type: application/json" -d "{}" }
curl.exe -s -o NUL -w "%{http_code}`n" -X POST https://<service>.onrender.com/v1/auth/request-code -H "Content-Type: application/json" -H "X-Forwarded-For: 203.0.113.77" -d "{}"
```
1. Set `TRUST_PROXY_HOPS=1`. Run step 1 (the first line): expect `400` twenty times, then `429`.
2. Run step 2 (the second line, a made-up `X-Forwarded-For`): expect `429` still. `400` means the number is too high.
3. Raise the number by one and run steps 1 and 2 again. Every change restarts the server and clears the counts.
   Go on as long as both steps end in `429`. The right number is the **largest** one where they do. Set it.
4. Last check: run step 1 again until it ends in `429`, then send one request from another network (for example a
   phone on mobile data): expect `400`. `429` means the number is too low.
5. If anything is unclear, clear the value.
