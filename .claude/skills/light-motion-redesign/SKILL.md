---
name: light-motion-redesign
description: "Replace a website's existing design with the \"Light Motion\" template - bright canvas, lavender band rows, one indigo accent, small coloured tags over huge bold headings, floating cards, tilted pastel cards, a dark CTA band - plus measured scroll motion (inertia scrolling, text rising from grey to ink, visuals growing from half size, buttons filling in last). Works on any stack (HTML, Tailwind, Next.js/React, Vue, Svelte, Astro, WordPress, Shopify, Webflow), any screen, RTL or LTR. First asks how deep to go: which sections, typography, keep or replace colours, keep texts, which sections animate, tempo and timing between sections. Never changes copy unless allowed. Use whenever the user asks to redesign, restyle or reskin a site \"in the light motion style\", \"with the scroll animations\", \"like the video we converted\", \"replace the site's design\", \"apply the design template\", \"a light design with scroll animations\", or wants this look or motion on an existing site, even without naming the skill."
---

# Light Motion redesign

This skill takes a working website and gives it the Light Motion look and motion, measured from a
reference video: a bright, airy page; one indigo accent with cyan and orange tags; floating cards;
pastel cards that arrive tilted; a dark closing band; inertia scrolling; and section entrances
where text rises from faint grey to full ink and buttons arrive last.

Two things matter most to the people who use it:
1. **Their site must keep working and keep its words.** A redesign that silently rewrites copy,
   breaks a form, hides content from screen readers, or causes horizontal scroll on a phone is a
   failure no matter how good it looks.
2. **They decide the depth.** Some want everything replaced; some want only the motion, or only the
   type scale, or their own colours inside the new layout. Ask, then do exactly that.

## Files in this skill

| File | Use |
|---|---|
| `references/questionnaire.md` | the questions to ask, options, defaults. **Read before asking.** |
| `references/tokens.md` | palette roles, "keep my colours" mapping, fonts per script, shape |
| `references/section-recipes.md` | how each section type looks in this style, and which effect it gets |
| `references/motion-spec.md` | measured timings, effects, tempo presets, accessibility rules |
| `references/stacks.md` | integration per stack (HTML, Tailwind, Next.js, Vue, WordPress, Shopify, builders, native) |
| `assets/light-motion.css` | tokens, components, effects. Settings blocks at the top |
| `assets/light-motion.boot.js` | inline `<head>` snippet that enables start states safely |
| `assets/light-motion.js` | runtime: section observer, stagger numbering, optional Lenis |
| `scripts/text_snapshot.mjs` | proves the copy didn't change (before/after diff) |
| `scripts/contrast.py` | WCAG contrast for colour pairs |

## Workflow

### 1. Inventory the site (read only)
- Stack and build: framework, CSS system (Tailwind version, SCSS, CSS modules, theme.json…), how
  fonts and scripts are loaded, RTL/LTR and language.
- Pages and sections, in order, with each section's real heading and its type (hero, features,
  pricing, FAQ, CTA…; see `section-recipes.md`).
- Current palette, fonts and any existing animation library (don't stack a second one on top).
- **Snapshot the text now**, before any edit: run `scripts/text_snapshot.mjs` on the rendered
  pages (dev server URL) or on the HTML/template files, save to a scratch file. If the site can't
  render locally, snapshot the source files that hold the copy.

### 2. Ask (questionnaire)
Follow `references/questionnaire.md`: round 1 (sections, typography, colours, texts), round 2
(where to animate, tempo, transitions between sections, smooth-scroll library), round 3 only if
needed. Use the inventory to name the user's real sections in the options. Skip anything the
request already answers; with no way to ask, use the defaults and say so in the report.

Then state the plan in a few lines (what changes, which files, which sections animate, which
timings). If it touches more than one file and the project's own rules ask for approval before
multi-file changes, wait for it.

### 3. Tokens and typography
- Add `assets/light-motion.css` in the project's style (or translate its blocks into the project's
  token system). Apply the colour answer using the mapping in `tokens.md`; apply the typography
  answer (full / scale only / keep).
- Check every new text/background pair with `scripts/contrast.py`. Fix derived colours, never the
  user's brand colour.

### 4. Sections
For each section in scope, apply its recipe from `section-recipes.md`. Restructure markup and
classes freely, but keep: every word (unless edits were allowed and approved), ids and anchors,
heading levels, links and their targets, form fields and names, `alt`/`aria-*` text, legally
required links (cancel, terms, privacy, accessibility, contact). Out-of-scope sections stay
untouched apart from global tokens, if those were chosen.

### 5. Motion
- Place the boot snippet inline in `<head>`, the runtime after content, as `stacks.md` shows.
- Mark animated sections `data-lm-section` and their parts `data-lm="text|rise|grow|tilt|cta|dark|pop|lift"`
  following the recipe table; mark excluded sections `data-lm-section="off"` or leave them bare.
- Apply the tempo and transition answers (`motion-spec.md` → Tempo presets): CSS variables on
  `:root`, `trigger`/`smoothScroll`/`smoothDuration` in `LightMotionConfig`.
- Smooth scroll: only with the user's yes and a vetted, pinned Lenis (see `stacks.md`).

### 6. Verify (do all of it; report what you could not run)
- **Copy:** run `text_snapshot.mjs` again and `diff` with the step-1 snapshot. It must be empty
  (or contain only the approved edits). This is the user's main guarantee, so never skip it.
- **Build:** the project's typecheck/lint/build/tests, if it has them.
- **Render:** if a dev server and a browser tool are available, look at desktop (≈1440), tablet
  (768) and phone (375 and 320) widths; no horizontal scroll at 320; no console errors.
- **Safety nets:** with the `lm-motion-ok` class removed, everything is visible (that is the no-JS
  and reduced-motion state); reduced motion disables Lenis; anchors land below a sticky header.
- **Accessibility:** contrast passes; one h1; focus ring visible; if axe-core is available, run it.

### 7. Report
In the user's language:
- what changed, by section, and the files touched
- the answers used (or defaults), with the final timing values, so they can tweak them later:
  "to change the gap between elements edit `--lm-stagger` in …"
- verification results, including the empty copy diff
- anything not checked, and any dependency added (name, exact version, why)

## Judgment calls

- **The site already animates.** Remove or disable its entrance animations in the redesigned
  sections rather than layering two systems; keep functional motion (menus, carousels).
- **Dark sites with "keep my colours".** Keep them dark; the layout and motion still apply
  (`tokens.md` → dark-theme sites).
- **Missing visuals.** Build floating cards from text already on the page, or neutral bars without
  words. Never invent testimonials, logos, numbers or names.
- **Huge sites.** Do the shared pieces (tokens, header, footer, runtime) once, then section templates,
  not every page by hand. Offer to stop after the home page for review.
- **No local preview possible** (e.g. only theme files). Make the change, verify statically
  (snapshot the template files, read the CSS for contrast), and say what still needs a live check.
