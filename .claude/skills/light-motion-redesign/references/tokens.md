# Tokens: palette roles, typography, shape

All values live in `assets/light-motion.css` (blocks 1 and 2). Components use **roles**, never raw
hex, so swapping a palette means changing values, not markup.

## Palette roles (reference values)

| Role | Value | Where it shows | Rule |
|---|---|---|---|
| `--lm-canvas` | `#FFFFFF` | page background | |
| `--lm-mist` | `#F7F7F9` | quiet sections (FAQ) | |
| `--lm-card` | `#FFFFFF` | cards | |
| `--lm-ink` | `#0A0A0A` | headings, primary pill buttons | |
| `--lm-text` | `#1B1B1F` | long text | |
| `--lm-muted` | `#5B5D6B` | secondary text | ≥ 4.5:1 on canvas, band and pastels |
| `--lm-line` | `#ECECF2` | hairlines | |
| `--lm-band` | `#ECECFE` | full-bleed band behind every 2nd feature row | |
| `--lm-accent` | `#7F89FD` | fills: phone frame, tags, CTA on dark | never text on white (3.1:1) |
| `--lm-accent-deep` | `#444BC4` | links, focus ring, accent text | ≥ 4.5:1 |
| `--lm-tag-1` / `--lm-tag-2` | `#68E8F9` / `#FE9563` | small tags above headings | ink text on them |
| `--lm-pastel-1/2/3` | `#FDE6B3` / `#DCF8FC` / `#FEE4D6` | step / testimonial cards | |
| `--lm-night` | `#080808` | dark CTA band + footer | `--lm-night-muted #A6A6B0` for text |

What the reference video's raw grey text was is lighter than `--lm-muted`; it fails AA, so the
template deliberately darkens it. Keep that.

## "Keep my colours" mapping

1. Collect the site's colours (CSS variables, Tailwind config, theme.json, SCSS vars, the most used
   hex values).
2. Assign each to the nearest role by **function**, not by hue: the site's page background →
   `canvas`; its main text → `ink`/`text`; its brand colour → `accent`; a darker shade of the brand
   (or a computed one) → `accent-deep`; its secondary/soft backgrounds → `band`, `mist`, pastels.
3. Missing roles: derive from the brand colour, e.g. `band` = brand mixed 10–12% into white
   (`color-mix(in srgb, var(--lm-accent) 12%, white)`), `accent-deep` = brand darkened until
   it reaches 4.5:1 on canvas.
4. Dark-theme sites: keep them dark. Swap the light roles (canvas/card/band) for the site's dark
   surfaces and make sure `ink`/`text`/`muted` are light. The structure and motion still apply.
5. Run `python3 scripts/contrast.py` on every text/background pair you created; fix anything
   below 4.5:1 (3:1 for large display text and UI borders) by adjusting the *derived* colour,
   not the user's brand colour.

"Brand colour as accent" mode: only `--lm-accent` (+ derived `accent-deep`, `accent-soft`, `band`)
comes from the site; the rest stays as the reference.

## Typography

The reference uses a geometric grotesk for display (bold, tight tracking, huge two-line hero) and a
neutral sans for body.

| Script | Display | Body | Notes |
|---|---|---|---|
| Latin | Plus Jakarta Sans 700 | Inter 400/500 | alternatives: Manrope, Sora / DM Sans |
| Hebrew | Rubik 700 | Heebo 400/500 | both cover Hebrew + Latin; alternatives: Assistant |
| Arabic | IBM Plex Sans Arabic 700 | Noto Sans Arabic | |
| Mixed | pick fonts that cover every script on the page | | check digits and ₪/€ glyphs |

Load fonts the way the stack already does (next/font, `@font-face` in the theme, Google Fonts
`<link>` with `display=swap`). Don't add a font loader the project doesn't use.

Scale (fluid, from `light-motion.css`): h1 `clamp(2.75rem, 5.5vw + .5rem, 4.75rem)`, h2
`clamp(1.875rem, 2.4vw + 1rem, 2.625rem)`, h3 `clamp(1.25rem, 1vw + 1rem, 1.75rem)`, body ~17px,
display tracking −0.02em, display line-height 1.08. "Scale only" mode applies these to the site's
existing families.

## Shape and depth

Tags radius 6px · cards 16px · boards 28px · buttons full pill · hairlines 1px · outlined button
1.5px · shadows soft and blue-tinted (`--lm-shadow-card`, `--lm-shadow-float`), never hard black.

## Decorations (use sparingly, always `aria-hidden="true"`)

- dot grids (`.lm-dots` with a `color`): one near the hero, one near a board
- one thin hand-drawn loop (SVG path, 1.5px stroke, ink at 70%) behind the hero cards
- soft quarter-circle or blurred blob in a pastel behind the hero visual
- geometric shapes in `--lm-night-card` inside the dark CTA band
