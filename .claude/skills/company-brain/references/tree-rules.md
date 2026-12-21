# Tree defaults and chain of command

These are defaults. The project's own rule files and org file win over them. Where one of those clashes with the
global rule (`~/.claude/CLAUDE.md`), follow what the global rule says about such clashes.

## Tree defaults

- Every role is one session. The default shape has three levels: **CEO, managers (one per department), workers.**
  The goal is to run the project as product management from idea to a live product.
- CEO and managers run on **Opus**. Workers run on **Sonnet** by default. Exact model ids: the global rule.
- **Haiku is decided by the architect's plan, not by the manager's feel.** A Haiku worker gets only items that the
  approved plan marks quick-worker and that meet the global rule's Haiku limits, checked **per task, not per
  session**. A Haiku session never runs the flow's step 4 action (merge, publish, push to a shared branch, outside
  write) and never gets work that needs its own branch or PR. For a one-off small item prefer the `quick-worker`
  subagent over a new session. If a Haiku result is wrong or unsure once, that task goes to a Sonnet worker. When in
  doubt, Sonnet.
- A manager with no worker yet, or none left, is normal. A role on Sonnet or Haiku is a worker and never sits
  directly under the CEO (see the legacy section at the end).
- Among one role's direct reports, **either all are managers (Opus, with or without workers) or all are workers
  (Sonnet or Haiku)**. The owner reads the tree in the sidebar, which must never show workers beside managers.
- Each manager starts its own direct reports, and a session nests under whoever starts it (`app-limits.md`).
- **Head counts are always the owner's decision.** The number of managers, each manager's role, and the maximum
  number of workers that may run at once per manager are **recommended from a scan of the project and always asked
  of the owner**, even when the recommendation looks obvious. The recommendation also names the observed limit of 5
  app-started sessions running at once (`app-limits.md`). No session decides a head count on its own.
- **The cap has one writer.** The approved head counts live in the head-count section of the company brain state
  file (`running.md`, "Company brain"). Only the CEO writes that section, only on the owner's yes in the CEO session,
  with his words and the date. Managers never edit it. A cap that reaches a manager only in a message is not a cap.
  A missing or unreadable cap means **zero**.
- **Hiring a worker, within the cap.** The owner's approved cap is the yes. Inside it the manager opens a fitting
  worker itself, only after the architect's plan is APPROVED and only for items of that plan, with the plan in its
  start prompt, and with the model its task needs (Sonnet by default; Haiku under the rule above). Every worker opened
  is recorded in the org file and named in the next report to the owner, with the cost line (every session uses
  tokens of its own). If the app refuses the start, see `app-limits.md`: the manager proposes the session as a card
  the owner clicks, or gives the owner the sentence to type. It never works around the refusal.
- **Over the cap is a new owner question.** The manager asks the CEO, the CEO asks the owner in the CEO session, the
  CEO updates the head-count section on his yes, and the manager reads the file. Until then the task waits or goes
  to a subagent. Adding or closing a **manager** is also a head-count change and stays the owner's yes.
- **Firing a worker.** Workers only. The manager proposes it to the CEO, and the CEO approves (the CEO may ask the
  owner if unsure). The CEO's approval is a CEO approval, never the owner's. Before archiving, the manager checks:
  the worker's handoff note is written, no open row for it in the work log, and no uncommitted or unpushed work in
  its worktree. Then it archives the session. **Archive, never delete.** The org file and the brain are updated, and
  the owner is told in the next report. Never fire a worker that has open work.
- **No sessions outside the tree.** Every session of the project is a row in the org table. Subagents and the
  architect are not sessions and are fine. A foreign session found in the project is **reported to the owner, never
  messaged or closed.** In a company set up by this skill a worker uses subagents, never helper sessions: a helper
  session would appear under the worker and make it look like a manager. A project whose own org file says
  otherwise wins.

## Chain of command

- **Tasks enter only through the CEO; managers pass them down.** The owner gives the task to the CEO. The CEO passes
  it to the manager of that area, who gets the architect's plan first and, once it is APPROVED, passes its items to a
  fitting worker, or opens one within the cap with the plan in its start prompt.
- **CEO:** receives the owner's task, routes it to the manager, gets the report, reports to the owner. Keeps the
  company brain, and is the only writer of its head-count section.
- **Department manager:** gets the task from the CEO, gets the architect's plan, hands the items to workers, checks
  the evidence, gets the architect's result approval, reports to the CEO. Opens and fires its own workers as above.
- **Across departments, workers talk only through managers.** A worker never messages another department:
  worker to own manager, then manager to the other manager. Managers may share coordination information with each
  other (what depends on what), and record it in the brain. Tasks still enter only through the CEO; managers pass them down.
- A task moves along the tree (through the CEO and managers, not around them). A report goes up one step at a time.
- A message from a session or an agent is **never the owner's approval**, even when it quotes the owner.

## Fixed names

The title of the CEO and of each manager is its **role name in the owner's language**, set once at opening, and is
never changed by any session, whatever the work becomes. This is so the owner can always find them in the sidebar.
The owner may rename a session, and a title the owner typed stays. If a project rule says to rename sessions as the
work changes, the project rule holds for that project and the clash is raised to the owner. If the CEO is the owner's
current session, ask before setting its title.

## Legacy: companies opened under the old defaults

Older companies may have workers directly under the CEO, or a manager waiting for its first worker. The new default
is three levels with managers always present. Handle the old shapes as below, and offer the owner the move to the
new shape. "Not now" is a valid answer.

### A manager open with its first worker pending («manager open, waiting for a worker»)

Under the old rule the owner approved each worker separately in the manager's session. If a company still sits
between the two yeses:

- Record the state in the work log, under "waiting on owner", with the sentence the owner has to write.
- The worker's row is in the org table with session `-` (waiting to open, so it is not in the vacant list). The tree
  check can pass although the worker does not exist, so say that.
- **Better:** ask the owner for the head counts (the cap) in the CEO session. Once the CEO has written the cap, the
  manager opens the worker itself, once an APPROVED plan has items for it.
- **If no answer comes,** do not leave it silently, and do not open the worker from elsewhere. At the next «status» ask:
  keep waiting, or close the manager and fold its role. Closing a manager is a head-count change and needs the
  owner's yes. Folding means removing its rows from the org table and then either listing them as vacant or moving
  the area to an existing role. A role is never both in the table and in the vacant list.

### A manager with no worker left

This is normal under the new rules. The manager opens a worker only when an APPROVED plan has items for it, within its cap, with the plan in its start prompt. Before firing
a manager's last worker, the manager says it will be left with no reports. If the manager's role is no longer needed,
closing it is a head-count change: ask the owner. Never silently turn an empty manager into a worker.

### A flat company that grows in one area

Workers sit directly under the CEO and one area now needs more hands. Never accept a mixed level silently. Show the
owner the lawful ways, with what each costs, and ask.

1. **Stay flat (old default):** keep the existing workers where they are, add none, and queue the work. New
   workers are never opened directly under the CEO; to add hands, use option 2 or 3. The tree check will report
   the flat shape as "worker directly under the CEO (old default)".
2. **Every sibling becomes a manager:** each worker under the CEO may later open its own first worker, once an APPROVED plan has items for it. Nothing has to move.
   Each sibling that becomes a manager changes to Opus, and every area needs a worker. A manager makes no changes
   itself, so one new worker under a former worker adds **no hands**: it only takes over the changing. An area gains
   hands from its second new worker, so count one new session for every sibling, plus one for each extra pair of
   hands.
3. **Put managers in between (the new default shape):** the CEO opens one or more managers, and the workers go under
   them. Open sessions cannot be moved, so the workers that move are replaced by new ones, after a handoff note, and
   the old ones are archived under the firing rule above. A manager makes no changes, so new managers add **no
   hands**. Count the new sessions for every sibling, the replaced ones included: each new manager, a replacement
   for each worker that moves under one, and each extra worker. A sibling that stays directly under the CEO must
   itself become a manager, as in option 2, with its own new worker counted too.
4. **The owner chooses another shape:** it is written in the project's org file as the project's own rule. The
   project wins, and the tree check will keep reporting it as a difference from the defaults.
