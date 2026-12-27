# Running the company, from task to release

## The path of a task

| Step | Who | Done when |
|---|---|---|
| 1. Route | CEO | WORKLOG has a row with the owner's words |
| 2. Plan | Manager | The plan names the goal, the files it may touch, the worker's model and why, the tests, the effect on personal data, and how to undo it |
| 3. Approve the plan | Architect agent if installed, otherwise the CEO | The verdict and its date are in WORKLOG |
| 4. Do | Worker | Committed on its own branch, with test results |
| 5. Check | Manager | Read the real diff and output. A report without proof is not done |
| 6. Pull request | Manager | PR to `develop`, CI green |
| 7. Approve the result and merge | As in step 3, then the owner's yes | Merged, branch deleted |
| 8. Record | Manager, CEO | `docs/tasks.md` has the actual hours, `docs/decisions.md` has any new decision, WORKLOG is closed |

Reading, searching and reporting need no plan.

## Branches (D46, D48)

- One task, one branch from the current `develop`, named `<type>/<short-name>`, for example `feat/reminders`.
- Never commit to `develop` or `main` directly. Never force-push.
- The worker commits its own files by name, never `git add -A`.
- With one worker at a time the normal project folder is enough. If two managers have workers at the same time, each
  worker gets its own folder (`git worktree`), its own installed packages and its own port.
- Changes that touch the same files, or the same database, go one after the other.

## Releases (D46)

- `develop` goes to `main` only when a planned group of tasks is merged and has been quiet for at least 3 days.
- Deploy and build only after that merge, never every day or two.
- Up to 15 builds a month for Android and 15 for iOS. Say how many are left before starting one, and update the count
  in COMPANY-BRAIN.
- If the app needs a new server route, the server is deployed first.
- Each of these needs the owner's own yes, given to the CEO.

## What every plan for this app must respect

The full list is in `CLAUDE.md`. These are the ones that are easiest to miss:

- Money is whole agorot, never decimals.
- Every query on user data filters by the signed-in `userId`.
- Text comes from the `he`, `ar` and `en` files, all three in the same change.
- Never edit a migration that already ran.
- Update `docs/privacy-data-map.md` in the same change as any new field, provider or log.
- No new package without the owner's yes.
- No button that does nothing, and no feature shown as working before it works.

## Haiku or Sonnet

Haiku only when the plan names the exact file, a mistake is visible at once, and the work is text or documentation.
Never Haiku for the database, sign-in, permissions, money, personal data, merges or releases. If a Haiku result is
wrong or unsure once, a Sonnet worker takes the task. When in doubt, Sonnet.

## The company files

- **ORG:** sessions only. Add the session id after opening. Changing a manager needs the owner's yes.
- **COMPANY-BRAIN:** state, not rules. Only the CEO writes sections 1 to 3. A manager writes its own area in section 4
  and its own rows in 5 and 6.
- **WORKLOG:** states are routed, plan approved, in work, checking, in review (PR), held (say why), closed. "Waiting
  on owner" holds one action or `-`.
- Read a file again right before editing it, and change only your own rows.

## Coming back after a break

1. Read the three files, then compare them with open branches, pull requests and the session list.
2. A session you cannot see is "unknown", not gone.
3. For each open row, check the real files before starting the work again.
4. A scheduled step in WORKLOG is not done until you see its result. Check it.
5. Report the differences. Change managers only on the owner's yes.

## Closing a session

A handoff note first (done, proof, open, where things are), no open row, nothing uncommitted or unpushed. A worker:
the CEO approves. A manager: the owner approves too. Archive, never delete, and update ORG. A manager left without a
worker gets one or is closed (D45).
