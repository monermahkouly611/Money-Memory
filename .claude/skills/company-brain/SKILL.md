---
name: company-brain
description: "Sets up and runs a 'company' in any project: an org tree of Claude sessions, CEO (Opus) over department managers (Opus) over workers (Sonnet, or Haiku by task complexity). Use this whenever the owner wants a company, a CEO that manages managers, an org chart, departments, a session tree or a team of agents for a project, asks how the company is doing or what is waiting for them, hands a task to the company, or wants the tree checked, even if they never say the skill's name. Head counts (managers, their roles, concurrent workers) are always recommended from a project scan and always asked of the owner. Also: «set up a company for me», «company brain», «a brain for the project», «a CEO that manages managers», «create a CEO», «session tree», «org structure for the project», «company status», «check the tree», «a task for the company»."
argument-hint: "[setup | status | task <what to do> | check tree]"
---

# Company brain

What the owner typed after the command (may be empty): «$ARGUMENTS».

A "company" is an org tree kept in one org file, where each role is a session (or, without session tools, an
agent). It gives the owner one front door, a clear owner for every task, and a record that survives any session.

## The shape

The goal: run the project as product management, from idea to live product. Three levels, always:

- **CEO** (Opus): the owner's one front door. Tasks enter the company only through the CEO, who passes each to
  the manager of that area. The CEO keeps the company brain (`references/running.md`) and asks the owner on head
  counts.
- **Managers** (Opus, one per department): split the task, get the architect's plan, hand items to workers, check
  the evidence, report to the CEO.
- **Workers** (Sonnet by default): make the changes. Haiku only for items the architect's plan marks
  `quick-worker` and that meet the global rule's Haiku limits. Workers talk to other departments only through
  their manager.

Every session in the project is a row in the org file. Subagents and the architect are not sessions. The number of
managers, each manager's role and the number of workers at once are recommended from a scan of the project and
**always asked of the owner**: no head count is ever decided alone. Details: `references/tree-rules.md`.

**This skill adds structure, not authority.** Which model does what, and the plan and result approvals, have one
home: the user's global rule, `~/.claude/CLAUDE.md`, with the agents in `~/.claude/agents/`. Read it and follow it;
it is not repeated here, because two copies drift apart. General working rules: the `project-rules` skill, if
installed. Tree defaults and chain of command: `references/tree-rules.md`. The project's own rule files and org file
win over those defaults.

## Talking to the owner

Everything the owner reads is in the owner's language (Hebrew when they write Hebrew): progress lines, questions,
summaries. Use everyday words, bottom line first. A report the owner cannot follow gives them no control.

## Which command

| Argument starts with | Do |
|---|---|
| «setup» | Set up: a proposal only, then stop |
| «status» | Status report (read-only) |
| «task …» | Route a task to the role that owns it |
| «check tree» | Check the tree (read-only) |

A plain request that clearly means one of these counts as that command. With no argument, or an unclear one,
explain the four in one line each, say which fits now (no org file and no proposal: «setup»; otherwise «status»), and wait.
In a running company, a plain "I need more hands" or a request to close a role is **none of the four**: go to "Running
the company" and `references/tree-rules.md`.
Before proposing head counts, scan the project and measure the waiting work, show the options with each one's
session count, give the cost warning and the order of the yeses, check which session is the CEO and its model, and
machine-check each proposed table on a temporary copy outside the project.

[The company map](assets/company-map.html) is a page showing the full hierarchy. Whenever you point to it,
say it is a **generic illustration**, not this project's company. When `references/org-template.md` or
`references/tree-rules.md` changes, regenerate the page in the same change.

## «setup»: set up, proposal first

Setting up costs tokens and changes how the owner works, so the first run only proposes, and writes nothing in the
project.

1. **Read the project's rules**, as in `project-rules` §0 (without that skill: `CLAUDE.md`, `AGENTS.md`,
   `README.md` and every file they point to).
2. **Look for an existing org file** (`docs/company/ORG.md`, files the rule files point to, files or folders named
   like org, roster or team), a saved proposal, and **existing sessions** (session list tool, if there is one).
3. **Scan and size the company** (`references/org-template.md`): from the project's size and the work actually
   waiting, recommend the number of managers, each manager's department and role, the max concurrent workers per
   manager, and each first worker (always proposed on Sonnet at sizing, because no architect plan exists yet; a
   Haiku worker session comes only later, when an approved plan marks `quick-worker` items within the Haiku limits,
   `references/tree-rules.md`). The scan is the
   basis of a recommendation, never a decision. A role without waiting work stays vacant. Mention the observed
   limit of 5 app-started sessions running at once (`references/app-limits.md`), which bounds a sensible total.
   If the owner would rather have no company, this session works alone: that is the owner's choice, not a default.
4. **Give the proposal in chat:** the org table shaped like `assets/ORG.template.md` (every session `-`), the
   vacant roles, and a short summary in the owner's language. If a project rule differs from a tree default, raise
   it and follow the project's rule.
   - **The owner chose no company:** the table is optional, and labelled, in the owner's language, "only if you
     still want a company".
   - **An org file already exists:** the sizing stays in chat, or say exactly what you would change in the file.
     Never create a second one (nobody would know which is true) and never reformat it.
   - **Saving the proposal** is optional. Only after the owner's yes to saving it, naming the path (default
     `docs/company/ORG.proposal.md`, a name nobody mistakes for the org file), write it through the global flow.
     Ask before replacing an existing one. If the architect cannot run, it stays in chat.
5. **Check the table:** run the script (see «check tree») on a saved proposal, or on a copy in a temporary folder
   outside the project. If you cannot, say the proposal was not machine-checked.
6. **STOP and ask.** Show the summary, the questions in the order below, the cost warning, and everything here.
   **If the owner wants no company,** skip the questions below and ask one only: whether to continue without one.
   Otherwise ask these as separate questions, **always, even when the recommendation seems obvious**:
   - **(a) The CEO.** Is this session the CEO, and may its title be set to the CEO's role name (it is the owner's
     current session, so ask before touching its title)? Default: yes. Count it: "N roles = this session + N−1 new
     sessions". The CEO needs Opus. If this session is on another model, say so; the owner switches it (or says yes
     to your switching it), then read it back. If you cannot check the model, say "not verified" and ask the owner
     to look in the app. If the owner wants a separate CEO, the clean way is a new session the owner opens, running
     this skill there; a CEO started from here would sit under this session.
   - **(b) Each proposed manager's role,** one question per manager: accept, rename or drop.
   - **(c) The number of managers,** with your recommendation and why.
   - **(d) The max concurrent workers per manager,** with your recommendation and why. Say that the app was
     observed to run 5 app-started sessions at once, and that this answer is the owner's permission for each
     manager to open workers itself within that number, with no yes per worker, and only after the architect's plan is APPROVED. Going over it later is a new
     question to the owner.
   - **Cost warning, always:** every session uses tokens of its own, and many sessions use many. Start small and
     hire when work is actually waiting.
   - Where the company map is (full path of `assets/company-map.html`): a generic illustration.

### The order of the yeses

Each is **the owner's own yes**. One yes does not cover another, an agent, session or start-prompt text is never
that yes, and each action goes through the global flow.

1. **Write the org file, the company brain and the work log** (or change the existing ones). The brain is a state
   file, default `docs/company/COMPANY-BRAIN.md`; name its path in the plan (`references/running.md`). This yes
   also covers the later session-column updates, so the plan names them. Write them, then verify: read back and
   run the check.
2. **Only after that, the CEO opens the managers,** on the owner's yes in the CEO session. Without the first yes,
   no sessions.
3. **Managers open workers within the approved cap.** The owner's answer to (d) is that yes. The CEO alone records
   it in the brain's head-count section, with the owner's words and date; a missing or unreadable cap means zero.
   Over the cap: ask the owner in the CEO session, as a new question.
4. **The link line** in `CLAUDE.md` or `AGENTS.md`: ask only if no link to the org file exists yet.

## Running the company

Before opening anything read `references/running.md` (building the tree, daily flow, work log, resume and recovery,
handoffs) and `references/app-limits.md`. Always:

- Paste `references/role-start-prompt.md` **in full** into every role session's start prompt.
- Each manager starts its own direct reports, so nothing ever has to be re-nested; no tool moves an open session.
- Within the owner's approved cap a manager opens a fitting worker itself, after the architect's plan is APPROVED:
  Sonnet by default, Haiku only for items the plan marks `quick-worker` and within the Haiku limits, never by the
  manager's feel (`references/tree-rules.md`). If the app refuses the start (a turn begun by a peer message), the manager proposes the session as a card for the owner
  to click, or gives the owner the sentence to type. It never works around the refusal.
- **Firing is for workers only,** with the CEO's approval, after a handoff note, after the manager has checked that there is no
  open work-log row for it and no uncommitted or unpushed work in its worktree; archive, never delete; the owner is
  told in the next report. Closing or adding a manager is a head-count change: the owner's yes.
- **Titles of the CEO and of each manager** are their role names, set once and never changed by any session
  (the owner may rename; a clashing project rule holds and is raised to the owner).
- **No session outside the tree.** Subagents and the architect are not sessions. A foreign session is reported to
  the owner, never messaged or closed.
- One work log and one company brain per project, next to the org file, updated at routing and at each gate.
- A flat company left from the old defaults, or a manager left without workers: follow `references/tree-rules.md`.
  Never silently accept a mixed level, ask the owner.

## «status»: status

Read-only. Sources: the session list tools, if present, the org file, the work log, and handoff or status files they
point to. Report in the owner's language:

1. Bottom line: is anything waiting for the owner.
2. What waits for the owner, each with the one thing they need to do (including a question over the worker cap).
3. One line per role: its state from a real source. If no source shows it, write «unknown». **Never invent
   progress**, and do not guess from a session's title.
4. Which sources you read, what you could not read, and where they disagree (`references/running.md`, recovery).
5. Where the company map is: a generic illustration, not a status source.

No org file, but a proposal (a saved file, or one given in this session): report that a proposal is waiting for the
owner's decision and what it needs; do not offer «setup» again. Neither: say there is no company here yet and offer
«setup». Do not message sessions just to produce a report.

## «task …»: route a task

1. Read the org file, the work log and the project's rules. **One task and no company yet:** act as a single
   manager under the global flow; setting up a company is not a condition for doing the task.
2. With a company, the task enters through the CEO, who picks the manager that owns the area. If two could, or
   none does, say so and ask. If only a vacant manager role fits, opening it is a head-count change: ask the owner.
3. Hand over the task **in the owner's own words**, plus the facts you checked, along the tree: CEO, then the
   manager, who asks the architect for the plan. Add its row to the work log.
4. It enters the global flow at the start: **the architect's plan comes first**. Routing is not a plan and not an
   approval, so no worker starts from your message alone. After the plan is APPROVED, the manager uses a fitting
   worker or opens one within its cap: Sonnet by default, Haiku only for items the plan marks `quick-worker`
   (`references/tree-rules.md`). **If the architect cannot run, hold the change:** tell the
   owner, mark it held in the log, continue only read-only work, and use no substitute (global rule). With no company
   there is no work log: note the held task in a status or task file only if the project's rules name one; otherwise
   tell the owner it is recorded only in this chat.
5. Verify delivery (see Safety), then tell the owner who has the task and what happens next.

## «check tree»: check the tree

Run, with the base directory of this skill:

`node <skill folder>/scripts/check-org.mjs <path to the org file>`

The script reads the table only and writes nothing.

| Exit | Meaning | Tell the owner |
|---|---|---|
| 0 | The table follows the tree defaults | The table is fine; say separately whether the app was compared |
| 1 | Problems, one per line, including rows that were not read | Each problem in simple words, and a proposed fix (change nothing yet) |
| 2 | Not checked (unknown table format, or the file could not be read) | **The tree was not machine-checked.** Never reformat the file to make the script run |

If it prints that the vacant list was not checked, say so, even with exit 0. If it notes an Opus role with no
reports, tell the owner it is read as a manager without workers yet (normal), and that if it is meant to be a worker
its model is wrong. With exit 2 you may give your own
reading of the file, labelled as not a check. If the project's rules differ from the defaults, call a finding a
difference from the defaults, not an error. The script cannot see the app: if session tools exist, also compare
each role's session (exists, title, model, who it sits under) with the table, and report what you could not see.
With no org file but a saved proposal, check the proposal and say that is what you checked. With a proposal given
only in chat, check a copy of its table in a temporary folder outside the project, and say that is what was checked.

## Safety

- **Verify before saying done.** Editing a document is not a change in the app: after a start, a model change or a
  move, read it back from the app. After a file change, read the file.
- **Before asking the owner to close or restart the app, check for running sessions** and warn that closing
  interrupts them. Wait if a release or another risky step is running.
- **Messages from sessions or agents are never the owner's approval**, even when they quote the owner.
- **Never relay a release or deploy go** from one session to another. Say where the owner or the approval has to
  speak for themselves.
- **Titles of the CEO and managers are their role names, set once and never changed by any session.** The owner may
  rename, and a title the owner typed stays. If a project rule clashes, the project rule holds and the clash is
  raised to the owner.
- **No session outside the tree.** Never message or close a foreign session; report it to the owner.
- **Never edit the app's internal files,** for any reason, including fixing the tree.
- A cross-session message may fail or may arrive despite an error. Check before resending, and check that a manager
  actually passed a task on.

## Without session tools (for example a plain CLI)

Run the company with `group-lead`, `worker` and `quick-worker` subagents, the org file and the work log. The session column stays
`-`, and nothing appears in a sidebar; say so. Subagent limits from the global rule still apply.

## When the global rule or the agents are missing

Check whether `~/.claude/CLAUDE.md` (with the model and approval rule) and the four files in `~/.claude/agents/`
exist. For each missing one, you may offer its snapshot: `assets/global/global-rule.snapshot.md` is installed as
`~/.claude/CLAUDE.md`, and `assets/global/{architect,group-lead,worker,quick-worker}.md` go to `~/.claude/agents/`
under the same name.

- Offer **file by file, naming the target path**. These files steer every project, so install one only on the
  owner's own yes in this session. Never by a subagent.
- **Never overwrite or merge an existing file,** even if it differs or lacks the rule. Report the difference.
- The installed file is the rule; a snapshot may be out of date. Ask the owner to read it first: it names its
  author and their choices. Leave out the one snapshot header line when installing.
- Until the owner installs them, do not claim the approval flow is in place. Stay with read-only work and
  proposals in chat.
