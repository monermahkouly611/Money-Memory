# Lockfile and exact versions (Meeting 21)

Problem found on 2 Dec 2026: the repo has no `pnpm-lock.yaml`, so every install (Render, a new laptop) may pick newer package versions than the ones we tested. `apps/mobile` also uses `expo: latest`, `react: *` and `react-native: *`, which can pick versions that do not match the Expo Go app on the phone.

Only the owner's PC can fix this, because the sandbox cannot run `pnpm install`. One command at a time, in PowerShell, from the project folder:

1. `git checkout develop` then `git pull`
2. `pnpm --filter mobile exec expo install --fix`
   Expo sets the versions that match its current SDK in `apps/mobile/package.json`. Check the diff: `expo`, `react` and `react-native` should now show real version numbers instead of `latest` and `*`.
3. `pnpm install`
   This creates `pnpm-lock.yaml`.
4. `pnpm test`
   All tests must pass. This is also the first time the API tests run (they were written without a way to run them in the sandbox).
5. `git add pnpm-lock.yaml apps/mobile/package.json`
6. `git commit -m "chore: commit lockfile and pin mobile versions"` then `git push origin develop`

After the lockfile is on `develop`, tell Claude. It will then:
- change the Render build command from `pnpm install --no-frozen-lockfile` to `pnpm install --frozen-lockfile` (in `render.yaml` and on the service), so a build fails loudly instead of installing different versions;
- log the decision in `docs/decisions.md`.

Rule of thumb from here: a new package is added with `pnpm add`, the lockfile change is committed in the same commit, and CLAUDE.md still says to ask before installing any new package.
