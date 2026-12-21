---
description: Commit, PR, version and branch name conventions
alwaysApply: true
---
# Commits and PRs

- **Conventional Commits:** `feat:`, `fix:`, `perf:`, `refactor:`, `test:`, `docs:`, `build:`, `ci:`, `chore:`, `revert:`; `!` or `BREAKING CHANGE:` for a breaking change.
- Subject line up to 72 characters, present tense, in English. The commit body explains *why*.
- Atomic commit: one logical change. No unrelated files.
- Branch names: `feature/<ticket>-short-desc`, `fix/...`, `chore/...`, `docs/...`.
- SemVer: MAJOR.MINOR.PATCH, a tag on main for every release, an automatic CHANGELOG.
- **A PR must include:** a description of the problem and the solution, how it was tested, screenshots for UI, impact on DB/infrastructure, a list of risks and rollback.
- A small PR (up to ~400 changed lines). Bigger than that - split it.
- Don't merge with red checks, conflicts or open review comments.
- No force push to shared branches. No rewriting published history.
