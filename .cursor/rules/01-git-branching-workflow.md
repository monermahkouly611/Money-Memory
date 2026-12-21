---
description: Branch model, Git and GitHub - develop/staging/main and update order
alwaysApply: true
---
# Branch model and Git

## Main branches (in the cloud on GitHub)
| Branch | Role | Environment |
|---|---|---|
| `develop` | Development and integration. The only local branch on the computer | Render Development |
| `staging` | Tests that mimic production, but is not production | Render Staging |
| `main` | Production. Users work on it, it must work without bugs | Render Production |

## Rules
- **On the local computer only `develop` exists as a main branch.** `staging` and `main` are not checked out for work and not edited locally.
- Work branches (`feature/*`, `fix/*`, `chore/*`, `docs/*`) **come before develop**: created from develop, short-lived, merged into develop by PR, and deleted after the merge.
- **No working directly on staging or main.** A change reaches them only through promotion.
- **A fixed, rising update order:** `develop` -> `staging` -> `main`. No skipping a step, and nothing is promoted to main that didn't go through staging.
- Promotion = a PR from `develop` to `staging`, then a PR from `staging` to `main`. No reverse merges.
- A hotfix also goes through the whole sequence (develop -> staging -> main), with no shortcuts. The sequence is fast when the pipeline is automatic.
- The main/staging/develop branches are protected (branch protection): no direct push, no force push, no deletion.

## Merging
- GitHub blocks merging until all PR checks are green (required status checks) and there is at least one review (or a documented self-review in solo work).
- Into develop: squash merge. Into staging and main: merge commit (keeps the promotion history).
- A branch must be up to date with the target before merging.

## The link to Render
**GitHub is the source of truth.** No manual deploys to Render. Updating a branch on GitHub triggers an automatic deploy to the matching environment.

## Local measures
- `git config pull.ff only`, `git config fetch.prune true`.
- Pre-commit hooks (lint, format, secret scan) through husky/lefthook.
- Commits and sign-off per `06-commit-pr-conventions.md`.
