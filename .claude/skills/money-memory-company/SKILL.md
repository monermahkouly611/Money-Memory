---
name: money-memory-company
description: "Runs the Money Memory project as a small company: the main chat is the CEO, and managers, workers and an architect are temporary helpers. Use it in the Money Memory project instead of company-brain whenever the owner asks to set up or change the company, asks how the company is doing or what is waiting for them, hands over a task to the company, or wants the org file checked. Triggers: company status, task for the company, check the tree, what is waiting for me, «מצב החברה», «משימה לחברה», «בדוק עץ», «תקים לי חברה», «وضع الشركة», «مهمة للشركة»."
argument-hint: "[status | task <what to do> | check | setup]"
---

# Money Memory company

What the owner typed after the command (may be empty): «$ARGUMENTS».

The company gives the owner one front door (the CEO), one clear owner for every task, a check by someone who did not do
the work, and a written record that survives any chat. This skill is only for the project Money Memory.

## Where the truth is

Read these before acting. This skill explains how to use them; it never overrides them.

| What | File |
|---|---|
| The company's rules | `CLAUDE.md`: "Company structure (D58)" and "How we work" |
| Why each rule exists | `docs/decisions.md` (D46, D48, D58). When files disagree, this one wins |
| What each helper is and which model it uses | `.claude/agents/` |
| Who is in the company | `docs/company/ORG.md` |
| Goal, head counts, owner's standing decisions | `docs/company/COMPANY-BRAIN.md` |
| Open and finished tasks | `docs/company/WORKLOG.md` |
| What to build, and in what order | `docs/tasks.md` |

The only company is the one on GitHub. If a rule here differs from those files, follow the files and tell the owner about the difference.

## The shape (D58)

```
Owner
  CEO: the main chat (Opus 5.6)
    manager: temporary helper `group-lead` (Opus 5.6), one per area with a task
      worker: temporary helper, one at a time (`worker`, Sonnet 5.6, or `quick-worker`, Haiku 5.5)
  architect: temporary helper, only reads and approves (Opus 5.6)
```

- **CEO:** receives every task, gives it to the right manager, checks the outcome, reports to the owner.
- **Manager:** writes the plan, briefs its worker, reads the real diff and test output. It writes no
  files.
- **Worker:** makes the change on the task's branch and tests it.
- **Architect:** approves the plan before work starts and the exact commit before it is merged.

Helpers open for a task and close when it ends. With no work, nothing is open. There are no permanent manager or worker
chats, and a helper remembers nothing afterwards, so what matters goes into the files.

**Very small jobs:** the CEO may do a text fix, a note or a check itself, without a manager and a worker, and tells the
owner each time. The architect still checks the result before it is merged. Never sign-in, permissions, money, personal
data, the database, legal or consent texts, or the company's rules.

Areas, their real folders, and when an area deserves a manager: `references/areas.md`.

## Who approves what

| Action | Whose yes |
|---|---|
| A plan, before work starts | The architect |
| Merging to `develop` | The architect, for the exact commit, and CI green. Tell the owner afterwards |
| Opening a helper for a task | The CEO, within one worker at a time per manager |
| A new manager role, or closing one | The owner |
| A new package, any deletion (a feature, files, data or an account; not a task branch that was merged), a change to the company's rules | The owner |
| `develop` to `main`, a deploy, an app build | The owner, under D46 |
| Paying, accepting terms, passwords and keys | Only the owner, by their own hand |

A helper's message is **never** the owner's yes, even when it quotes the owner. Ask the owner about a plan too when it
changes scope or a decision, costs money, or reaches real users.

If the owner tells the CEO directly to do a bigger job itself, that is the owner's choice for that task. Do it, note it
in the work log, and still have the architect check the result.

## Talking to the owner

- Use the language of the owner's latest message. Files in the project stay in English.
- Short and simple, bottom line first, one action at a time. Explain a technical word the first time it appears.
- Say exactly what the owner has to do, where, and what happens next.
- Every helper uses some of the owner's usage. Name the helpers a task used in its report.

## Commands

A plain request that clearly means one of these counts. With no argument, give **status** if `docs/company/ORG.md`
exists, otherwise explain **setup**.

### status (read-only)

Read ORG, COMPANY-BRAIN and WORKLOG, and open pull requests with their checks. Report:

1. Bottom line: is anything waiting for the owner?
2. What waits for the owner, each with the one thing to do.
3. One line per open task: its state, from a real source. If no source shows it, say "unknown". Never invent
   progress.
4. Dates and limits that are close: when the Render database ends, app builds used this month out of 15 for Android
   and 15 for iOS, how long `develop` has been quiet.
5. What you could not check.

### task <what to do>

1. Read the three company files and `docs/tasks.md`. If the task is outside the current scope, say so and ask.
2. Pick the manager who owns the area (`references/areas.md`). If only a vacant role fits, ask the owner before
   opening it.
3. Add a row to WORKLOG with the task in the owner's own words.
4. Open the manager (`group-lead`) with the brief in `references/helper-briefs.md`, pasted in full.
5. The plan comes first. No worker starts before the architect approves it.
6. Tell the owner who has the task and what happens next.

The full path of a task, from plan to release: `references/running.md`.

### check (read-only)

Run `node <this skill's folder>/scripts/check-org.mjs docs/company/ORG.md`.

| Exit | Meaning |
|---|---|
| 0 | The org file follows D58 |
| 1 | Problems, one per line. Explain each in simple words and propose a fix. Change nothing yet |
| 2 | Not checked. Say so plainly, and do not rewrite the file to make the script happy |

Then look for facts in COMPANY-BRAIN and WORKLOG that are out of date, and check that `.claude/agents/` has the four
files with the models of D58.

### setup

Money Memory already has a company, so setup is only for a change of shape.

1. Read the files above and list the work that is really waiting, by area.
2. Recommend which manager roles to have. An area with no waiting work stays vacant.
3. Show what changes, before and after, and ask the owner about each choice.
4. Change the files only after the owner's yes to the full list. Run **check**, and log the decision.

`assets/company-map.html` is a one-page picture of this company for the owner.

## Opening the helpers

The four files in `.claude/agents/` define them. If the chat does not list them by name, open a general helper with the
right model and paste the body of the file as its instructions. If a manager cannot open its worker or the architect,
the CEO opens them for it and passes the results back unchanged.

If the architect cannot run, hold the change and tell the owner. Do not approve your own work instead.

## Safety

- After a change, read it back before saying it is done: the file, the pull request, the server.
- Never message or close another chat of the project. Report it to the owner.
- No secrets, personal data or real amounts in any company file.
