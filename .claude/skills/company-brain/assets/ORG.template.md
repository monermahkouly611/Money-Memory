# Company org file: <project name>

<!--
Copy this shape. Keep the table header exactly as written: the tree check looks for it.
parent: the key of the manager; "-" for the root only.
model: the family word (Opus, Sonnet or Haiku) or a full model id. CEO and managers are Opus; workers are Sonnet,
or Haiku only for items the architect's plan marks quick-worker.
Workers never sit directly under the CEO. The maximum number of concurrent workers per manager is not kept here: it
lives in the company brain state file (default docs/company/COMPANY-BRAIN.md), written only by the CEO.
session: "-" until the session is opened, then its id.
Keep the heading "Vacant roles": the tree check reads the bullets under it.
A role is in the table or in the vacant list, never both. A table row with session "-" is waiting to open, so it is
not vacant.
Replace the example rows with the real company. Delete this comment.
-->

## Org table

| key | role | parent | model | session |
|---|---|---|---|---|
| ceo | CEO | - | Opus | - |
| tech | Technology | ceo | Opus | - |
| engineering | Engineering | tech | Sonnet | - |

## Vacant roles

- product - Product
- marketing - Marketing
- business - Business
- sales - Sales
- operations-hr - Operations and HR

## Summary for the owner

**Bottom line:** <one sentence: which company is proposed, and what is needed from you now.>

**Who is in the company:** <one line per open role: what it does, and what real work is waiting for it.>

**Vacant roles:** <which roles are not opened now, and why.>

**Cost:** every session uses its own tokens. Many sessions use many, so start small and add only when work is waiting.

**How many sessions:** <N roles = this session (the CEO, if you approved) plus N minus 1 new sessions. The smallest company: a CEO, one manager and one worker. Note: the app appears to run at most 5 sessions it opened at the same time.>

**Each manager's role:** each manager gets a proposed role. You decide for each one: approve, rename or drop. You also decide how many managers there are. I recommend based on a scan of the project, but I don't decide alone.

**How many workers at once:** each manager gets a recommended maximum number of workers working at the same time, based on how much work is waiting in its area. You approve the number. Up to that number the manager opens a suitable worker itself, without asking you about each one. Every worker opened is recorded in the org file and appears in the next report to you, with the cost line. Going over the number needs your approval again, and only you answer.

**Model for each worker:** the CEO and managers on Opus. A worker on Sonnet by default, and on Haiku for small, closed jobs that the architect (the reviewer who approves every work plan) marked as suitable. When in doubt, Sonnet.

**What needs your approval, in order, each one separately (each approval is given in the session that carries it out; the maximum number of workers is approved in the CEO's session, and the managers open the workers):**
1. Write the org file, the company brain file (default: docs/company/COMPANY-BRAIN.md, where the numbers you approve are recorded with the date and your words) and the work log. This approval also covers recording every session that opens (its id) in the org file, without asking again.
2. Only after that: open the managers' sessions (from the CEO's session). Without approval 1, no sessions are opened.
3. Open workers: managers open workers up to the maximum you approved. The CEO records it in the company brain, and a new question is asked only to go over it.
4. Add a line to CLAUDE.md or AGENTS.md that points to the org file. <only if there is no pointer yet; otherwise delete.>

**My recommendation:** <what to approve, in one sentence.>
