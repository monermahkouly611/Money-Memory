# Running the living company

Read this before opening anything, together with `app-limits.md` and `tree-rules.md`. Nothing here starts before
the org file is written and verified («setup» in SKILL.md).

## Building it

- **Build it so nothing ever has to be re-nested.** Each manager starts its own direct reports: the CEO opens its
  managers, each manager opens its workers. Never start a role "for" another manager, and never detach a role
  session. An older session that fits a role but sits elsewhere stays where it is: record it in the org file and
  have it report to its manager.
- If sidebar tools exist, keep **one sidebar group named after the project** for the whole company.
- **Set each session's model by its role** at start, then read it back. Managers and the CEO: Opus. Workers: Sonnet
  by default, Haiku only under the rule in `tree-rules.md`.
- **Set the title of the CEO and of each manager once**, to its role name, and never change it afterwards.
- **Start prompt:** paste `role-start-prompt.md` in full.
- **Workers are opened by their manager within the owner-approved cap** (read from the company brain), only after the
  architect's plan is APPROVED and only for items of it, with that plan in the worker's start prompt. The cap is the
  owner's yes. If the app refuses a start, the manager proposes the session as a card the owner clicks, or gives the
  owner the sentence from `role-start-prompt.md` and the session to write it in. Only the owner types it. Never send
  it for them and never work around the refusal.
- **Open in small waves:** one manager, verify, then the next; workers open later, per approved plan. The app may cap how many
  sessions run at once (5 were seen, `app-limits.md`), and a mistake in the shape is cheap only while the tree is
  small.
- After each start, record the session id in the org file's session column. Every worker opened is also named in
  the next report to the owner, with the cost line.

## Company brain

The company brain is a **state file**, never a rules file. Default path `docs/company/COMPANY-BRAIN.md`, next to the
org file.

- If the project already has a state file for this, use it, never a second one.
- If a file of that name or purpose holds **rules** (for example a file that is the home of model and approval
  rules), never write to it: agents appending decisions there would be editing rules. Ask the owner where state goes.
- Creating the file is named in yes number 1 of «setup». No secrets and no personal data in it.

Sections:

1. **Goal and product stage.** The project goal in one line, and where the product stands: idea, spec, build, test,
   launch, measure. Written by the CEO.
2. **Owner's standing decisions.** Each with its date and the owner's words. Written by the CEO.
3. **Head counts.** The number of managers, each manager's role, and the maximum number of concurrent workers per
   manager, each with the owner's words and date. **Written only by the CEO, only on the owner's yes in the CEO
   session.** Managers never edit it. This section is the cap: missing or unreadable means zero.
4. **Departments and areas.** One subsection per department, with its areas. **Each manager writes only its own
   department subsection** and reads the file again before editing it.
5. **Cross-department dependencies.** What one department waits for from another, open items only. A manager adds and
   closes only its own rows here (rows where its department is the one waiting). Workers never write here: they ask
   their manager.
6. **Decisions log.** Date, who decided, what, why. The CEO appends company-wide decisions; a manager appends only its
   own rows (decisions it made inside its department).

"Own section" for a manager means its department subsection (4) plus its own rows in 5 and 6, and nothing else. Same
wording everywhere (this file, `role-start-prompt.md`, the company map), so a manager never edits another's rows.

The brain adapts as the project changes: the CEO proposes shape changes to the owner, and never changes a head count
alone. Managers read the brain before each task. At each gate a manager reports to the CEO, and the CEO updates the
brain.

## Daily flow

Owner → CEO → the manager of the area → architect (plan) → worker (an existing fitting one, or one the manager
opens within its cap, Sonnet or Haiku as the plan says) → evidence → architect (result) → merge or other approved
action → report, one step up each time. Who does which step: `tree-rules.md`. The gates, who may run the final
action and what to do when the architect cannot run: `~/.claude/CLAUDE.md`. Follow that text.

Over the cap: the manager asks the CEO, the CEO asks the owner, the CEO updates the head-count section on his yes.

## Firing a worker

Workers only. Closing a manager is a head-count change and needs the owner's yes.

1. The manager proposes to the CEO, with the reason.
2. The CEO approves or declines. This is the CEO's approval, not the owner's.
3. The worker writes its handoff note (done, proof, open, where things are) into the project.
4. The manager checks: the note is written, no open row of that worker in the work log, no uncommitted or unpushed
   work in its worktree.
5. The manager archives the session. **Archive, never delete** (`app-limits.md` on reopening).
6. The org file and the brain are updated. The owner is told in the next report.

Never fire a worker that has open work.

## The work log

One per project, **next to the org file** (default `docs/company/WORKLOG.md`). It is how the company remembers what
is open when a session is gone. If the project's rules already name a task or status log, use that one instead of
creating a second.

| task | owner role | plan id | state | waiting on owner | proof |
|---|---|---|---|---|---|

- State: routed, plan approved, in work, checking, result approved, done, or held (say why).
- Updated **at routing and at each gate**, by the role doing that step. These are status notes, which the global
  rule lets a session save without a gate. Creating and keeping the log is covered by the org-file yes.
- Read the file again before editing it, and change only your task's rows.
- "Waiting on owner" holds the one thing the owner has to do, or `-`.
- No secrets and no personal data.

## Resume and recovery

When coming back to the company, or when a session seems gone:

1. Read the org file, the company brain and the work log.
2. Compare each role with the session list tool, if there is one: found, missing, archived, another model, or
   sitting under another session. What you cannot see is unknown, not missing. A session of the project that is not
   in the org table is foreign: report it to the owner, never message or close it.
3. Report the differences. Change nothing about managers or head counts without the owner's yes.
4. **Missing CEO:** propose a replacement, normally the session the owner is talking in.
   **Missing manager:** propose a replacement, which is a head-count change, so the owner's yes.
   Nothing is re-parented: sessions that sat under the missing one stay where the app shows them. Offer both: they
   report to the replacement by the org table (the sidebar will not match, say so), or the replacement opens new
   ones after handoff notes. The owner decides.
5. For each open row in the work log, check the real state and the proof before restarting or resending anything.

## Keeping it alive

- Before a worker is archived, it writes a **handoff note** (see "Firing a worker"). Without the note, what the
  session knew is lost to the company.
- Keep the org file true: opened, finished, archived, vacant. **Session ids are covered by yes number 1 (the
  org-file yes). Worker rows added or removed within the cap are covered by the owner's head-count yes.** Any other change to the org file (a manager, a role, a
  model, the shape) needs the owner's yes and goes through the global flow.
- A manager with no worker is normal (`tree-rules.md`, legacy section for the old handling).

## Companies opened under the old defaults

Some companies were opened when every worker needed the owner's own yes in the manager's session, or with workers
directly under the CEO. For these, see the legacy sections in `tree-rules.md` (a manager waiting for its worker, a
manager with no worker left, a flat company that grows). Say that the company is on the old defaults, and offer the
owner the head-count questions that move it to the new rules. Until the owner answers, keep working under the old
rules.

## The proposal file after the org file exists

Once the org file is written and verified, `ORG.proposal.md` is out of date. Ask the owner about deleting it (it can
be part of the org-file question, named in the same plan). While both exist, the org file is the only truth: say that
a leftover proposal is there, and never read it as the company.
