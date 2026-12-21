# The questionnaire

Ask before touching any file. The answers decide everything else, and a redesign done to the wrong
depth is expensive to undo. Ask in the user's language (Hebrew users get Hebrew questions).

**Skip what is already answered.** If the request already says "keep my colours" or "no animation
on pricing", don't ask that again. If the user says "use the defaults" (in any language) /
gives no way to answer (an automated run), use the defaults below and list them in the report.

Use the AskUserQuestion tool when it exists (max 4 questions per call, 2–4 options each, the
recommended option first with "(Recommended)", in the user's language). Without it, ask once in chat as a short
numbered list with the default marked, and accept "1b 2a…" style answers.

Put the inventory you built in step 1 into the questions, so the user picks from *their* sections,
not abstract ones.

## Round 1: how deep (one call, 4 questions)

| # | Question | Options (default first) |
|---|---|---|
| 1 | **Sections:** which parts of the site get the new design? | All sections and pages · Only the sections I pick · Only the home page · Only global tokens (colours, type, buttons), keep layouts |
| 2 | **Typography** | Full (display + body fonts and the type scale) · Scale only (keep my fonts, apply sizes, weights, tracking) · Keep my typography |
| 3 | **Colours** | New palette from the template · Keep my colours (map them onto the template's roles) · Keep my brand colour as the accent, rest from the template |
| 4 | **Texts** | Keep every word exactly as it is · Allow small structural edits (e.g. split a heading into a tag + title) shown to me for approval first |

## Round 2: motion (one call, 4 questions)

| # | Question | Options (default first) |
|---|---|---|
| 5 | **Where to animate** | Every redesigned section · Only the sections I pick · Hero and final CTA only · No animations (design only) |
| 6 | **Tempo inside a section** (durations and the gap between elements) | As in the video (stagger 80 ms, text 800 ms) · Faster (×0.75, stagger 60 ms) · Slower (×1.25, stagger 110 ms) · Custom (I'll give numbers) |
| 7 | **Transition between sections** (when the next section starts and how long the scroll glides) | As in the video (enters at the lower third, smooth scroll 2 s) · Lighter (enters at the lower quarter, smooth scroll 1.2 s) · Native scroll, keep the entrances · Custom |
| 8 | **Smooth scrolling library** (only if 7 kept smooth scroll) | Add Lenis (vetted before install) · No library, native scrolling |

Map answers to settings with `references/motion-spec.md` → "Tempo presets".

## Round 3: only when needed

- **Picking sections** (1 or 5 = "only the ones I pick"): one multiSelect question per up to 4 sections,
  labelled with the section's real heading ("Hero: Work smarter", "Pricing", "FAQ"…).
- **Custom numbers** (6 or 7 = Custom): ask in chat for any of: stagger (ms), text duration (ms),
  visual duration (ms), CTA delay (ms), section delay (ms), trigger point (% from the bottom),
  smooth-scroll duration (s). Anything not given keeps the video value.
- **Fonts** (2 = Full) when the site's language needs a choice, e.g. Hebrew: offer Rubik + Heebo
  (default), Assistant, or the site's current Hebrew font.

## Defaults (when nothing can be asked)

All sections · Full typography · New palette · Keep every word · Animate every redesigned section ·
Tempo as in the video · Transitions as in the video · Smooth scroll only if Lenis is already in the
project or can be vetted; otherwise native scrolling.

Record the final answers in the report (and, if the project has a docs/design folder, in a short
`light-motion.md` there) so a later run can reuse them.
