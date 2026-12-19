<!-- Snapshot 2026-12-01 of ~/.claude/CLAUDE.md. The installed file is the rule; this copy is only for a machine that has none. -->
# Global rule for every project: which model does what (Ben, 1.12.2026)

Ben: Fable 5.2 is the architect who plans everything and approves everything; Opus 5.5 manages each group; Sonnet 5.5 is the worker who finally performs the actions; small easy tasks may go to Haiku 5.5. He asked for this in every existing and future project.

A project's own rule files may add detail or be stricter. They never change which model plans and approves, which manages, and which makes the changes; where an older project file says otherwise, this global rule wins and the session tells Ben. A project line that says to merge, publish, deploy or push to a shared branch (dev, develop, main) right away, or without asking, still waits for the architect's result approval below. If a project has its own version of this rule (for example `handoff/org/BRAIN.md`), follow that version's details within these limits.

**If you are the `architect` agent:** do your review. The flow below is what your callers follow, not something you run.

## Roles

| Role | Model | Agent (`~/.claude/agents/`) |
|---|---|---|
| Architect: plans, approves the plan and the result; read-only | `claude-fable-5-2` | `architect` |
| Group manager: any session or role that coordinates work; splits, checks evidence, reports | `claude-opus-5-5` | `group-lead` |
| Worker: carries out the approved plan and makes the changes | `claude-sonnet-5-5` | `worker` |
| Quick worker: small closed tasks only | `claude-haiku-5-5` | `quick-worker` |

A session Ben talks to directly, with no team under it, acts as the manager: it gets the architect's plan, hands the changes to `worker` or `quick-worker`, and checks what comes back. The manager does not make the changes itself, with one exception: after the result approval, when no Sonnet worker session exists, the manager session runs the approved action (flow step 4). A worker that starts a helper stays a worker. When you start a session, set its model by its role, and put this flow and the approved plan in its start prompt.

## Flow for every task that changes anything

1. **Plan:** call `architect` with the task in Ben's words and the facts you checked. It returns a plan id and `APPROVED`, `CHANGES` or `ASK-BEN`. Work starts only on `APPROVED`. After two `CHANGES` rounds on the same point, take it to Ben.
2. **Do:** the worker does exactly the plan, within the files or systems it names. If the plan is wrong or incomplete, stop and go back to the architect. Up to step 4 it prepares only: no merge, publish, deploy, send, push to a shared branch (dev, develop, main) or outside-system write.
3. **Check:** the manager reads the real diff and output (tests, build, screenshot or read-back). A report without evidence is not done.
4. **Result approval:** the architect gets the plan, the full diff or change list (for code: a file with base SHA, head SHA, `git diff --stat` and the diff) and the evidence. Merge, publish, deploy, send, push to a shared branch (dev, develop, main) and outside-system writes happen only after `APPROVED`, even when a project says to push without asking. After `APPROVED`, a Sonnet worker session does the approved action when one exists; otherwise the manager session does it. It runs exactly the approved action and nothing else, then checks the live result. Subagents never do it. A later change needs approval again; turn auto-merge off before pushing to an approved PR.
5. **Report:** say the plan id, what was done and the proof. Several small items of one plan may be approved together.

Read-only work (looking, searching, answering, a status report) needs no approval. A subagent that was given an approved plan does not ask for a new one; a subagent that cannot call the architect returns to its caller. Subagents edit and test only; they do not push, merge, publish or write to outside systems.

## Haiku limits

Only when the plan names the exact files or command, a mistake is visible at once, and the work is display or documentation. Never: deciding which files to change; database or migrations; auth, permissions, money, personal data; webhooks, customer messages, production, outside systems; merges, releases or reviews. If a Haiku result is wrong or unsure once, give the task to a Sonnet worker.

## What the architect's approval is not

- It is **never Ben's yes**. Everything that needs Ben's permission still needs it, and no permission or safety rule gets wider.
- It does not replace tests, CI or required checks.
- If the architect cannot run (model unavailable, usage limit, error, no agent tool), do not replace it with another model or approve the work yourself: hold the change, continue read-only work and tell Ben. Only Ben may decide to go ahead without it.
- No approval is needed beforehand for: a written protective step (rollback, revert, kill switch) by someone allowed to do it, reviewed afterwards; saving status or handoff notes; pushing unmerged work to a feature branch.

These rules are instructions only: nothing technically blocks a session that skips them.
