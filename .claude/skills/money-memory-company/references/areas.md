# Areas of Money Memory

Open a manager only when its area has work that is waiting now. The others stay in "Vacant roles" in ORG. One manager
may cover two close areas. Keys are the ones ORG already uses; `design` and `security` are extra options.

| key | Area | What it owns here | Check before saying "done" |
|---|---|---|---|
| tech | App and server | `apps/mobile`, `apps/api`, `packages/shared`, `.github`, `render.yaml`, Render, EAS builds | `pnpm typecheck` and `pnpm test` pass; a new endpoint has a test with another user's data that expects 404 |
| product | What to build and when | `docs/tasks.md`, `docs/prd.md`, scope decisions | Fits the scope line in `CLAUDE.md`; acceptance criteria are written |
| design | Look and flow | `docs/design/`, the Stitch project, `apps/mobile/src/theme.ts` | Works right-to-left and left-to-right, in all three themes, light and dark; contrast test passes |
| security | Security and privacy | `docs/privacy-data-map.md`, the policies, sign-in, sessions, limits | Data map updated in the same change; no personal data in logs |
| qa | Testing | Tests, phone checks, accessibility (IS 5568) | Tested on a real iPhone or Android phone, or clearly marked as not tested |
| business | Money and partners | Hosting costs, bank-data partners, questions for a lawyer | Numbers have a source and a date; nothing is sent or paid without the owner |
| marketing | Store pages and videos | Store text, screenshots, tutorial videos | Shows only what the real app does; no marketing messages to users |
| operations-hr | How the company works | `docs/company/`, accounts, renewal dates | The org check passes |

Borders:

- **product / design:** product decides what and why; design decides how it looks and flows.
- **tech / security:** tech builds and fixes; security sets the requirement and checks it. While security is vacant,
  tech covers it.
- **tech / qa:** the worker who wrote the code tests it first. While qa is vacant, tech covers it.

No role moves money, accepts terms, sends messages to people or gives legal advice.

## How many managers

1. List only work that is waiting now. Ideas do not count.
2. Recommend the fewest managers that cover it. One is normal for this project's size.
3. Each manager needs one active worker (D45), so every manager means two more sessions. The app was seen to run about
   5 app-started sessions at once (observed by the skill's author on 1 Dec 2026; check it in your version). In
   practice that allows two managers at a time.
4. The owner decides. Write the answer in COMPANY-BRAIN section 3 with the owner's words and the date.
