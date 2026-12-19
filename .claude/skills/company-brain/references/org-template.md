# The full company, and how to size it

A catalogue, not a hiring list. **Open only roles that have real work now.** Every other role goes in the
"Vacant roles" list of the org file, so the owner sees what exists and can hire later. Keys are short, stable and
unique. Role names shown to the owner are in the owner's language.

## Catalogue

| key | role | usually reports to |
|---|---|---|
| ceo | CEO | the owner (root of the table, parent `-`) |
| tech | Technology | ceo |
| engineering | Engineering | tech |
| backend | Backend | tech |
| frontend | Frontend | tech |
| mobile | Mobile | tech |
| devops | DevOps / cloud | tech |
| qa | QA / automation | tech |
| product | Product | ceo |
| product-manager | Product manager | product |
| designer | Product designer | product |
| analyst | Product analyst | product |
| business | Business | ceo |
| marketing | Marketing | business |
| sales | Sales | business |
| bizdev | Business development | business |
| customer-success | Customer success | business |
| operations-hr | Operations & HR | ceo |
| hr | HR | operations-hr |
| talent | Talent acquisition | operations-hr |
| finance | Finance | operations-hr |
| office | Office operations | operations-hr |

`engineering` is the general developer role; add `backend`, `frontend` or `mobile` when one area has work of its own.
All Technology roles sit side by side, so the full catalogue keeps every level uniform.

"Usually reports to" is the shape of a large company. A small one skips middle levels, but never the manager level:
a department manager sits under the CEO, and a worker reports to the nearest manager above it, never directly to
the CEO. In the catalogue, a role that reports to `ceo` is a manager (Opus); the roles below it are workers.

A role's title never widens what it may do. No role, finance, HR and sales included, moves money, hires, accepts
terms or sends messages to people on its own: whatever needs the owner still needs the owner.

## Sizing

The shape is always CEO, then managers, then workers. Head counts are **recommended from a scan and always asked of
the owner**; the skill never decides them alone.

1. Scan the project and list only work that is **actually waiting**, grouped by area. Ideas and "someday" items do
   not count. No waiting work in an area means no department for it.
2. Recommend the managers: one per department that has waiting work, each with a proposed role (a catalogue key or
   a role the project needs). The owner is asked about **each manager's role** (accept, rename or drop) and about
   the number of managers. One manager can cover several close areas.
3. Recommend the **maximum number of workers working at the same time under each manager**, from the amount of
   waiting work in that area. Also name each first worker; propose every first worker on Sonnet. No architect plan
   exists yet at sizing time, and Haiku is decided by the architect's plan per task, never per session by feel. A
   Haiku worker session is opened later, and only when an approved plan marks quick-worker items that meet the
   global rule's Haiku limits; a one-off small item uses the quick-worker subagent instead. The owner is asked for
   the cap of each manager. Going over a cap later is a new question to the owner.
4. In the recommendation, say that the app was seen to run at most 5 app-started sessions at once (`app-limits.md`,
   "verify in your app version"). Count the CEO, the managers and the workers working together, and keep the total
   cap under it, or tell the owner what happens when it is reached.
5. Check the shape against `tree-rules.md`, write the org file and the cap into the company brain state file only
   after the owner's yes, and run the tree check. Open sessions cannot be moved later, so pick the depth before
   opening anything.

## Shapes

**Smallest working company:** a CEO, one manager and one worker. A worker never sits directly under the CEO, so
this is the smallest tree in which work gets changed. A CEO with one manager that has no worker yet is a valid table
(the tree check prints a note), but nothing gets changed until that manager opens a worker.

```
ceo (Opus)
  tech (Opus)
    engineering (Sonnet)
```

**Several departments:** one manager per department that has waiting work, with its workers under it. Worker models
start on Sonnet. A Haiku worker session appears only later, when an approved plan marks quick-worker items.

```
ceo (Opus)
  tech (Opus)
    backend (Sonnet)
    frontend (Sonnet)
    docs (Sonnet)
  business (Opus)
    marketing (Sonnet)
```

A manager with no worker yet is normal (for example right after its last worker is fired): the row stays, and the
cap in the brain decides how many workers it may open.

**Legacy, not for new companies:** workers directly under the CEO. It was the old default for small projects. A
company already open this way keeps working, and the tree check reports it as "worker directly under the CEO (old
default)". To move it to the new shape, see "A flat company that grows in one area" in `tree-rules.md`.

```
ceo (Opus)
  engineering (Sonnet)      <- legacy: a worker directly under the CEO
```

**Not allowed:** a worker beside a manager under the same parent.

```
ceo (Opus)
  tech (Opus)
    backend (Sonnet)
  marketing (Sonnet)        <- a worker beside a manager
```

Fix it in the proposal: add `business` (Opus) above `marketing`.

**One job only:** a CEO, one manager and one worker is still a company. A CEO with one manager and no worker yet
also passes the tree check, with a note. A table with fewer than 2 roles is rejected by the tree check, and a lone
CEO is not a company yet. If the owner wants no company, the session simply works alone.
