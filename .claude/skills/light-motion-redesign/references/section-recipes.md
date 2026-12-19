# Section recipes

How to restyle common section types. Identify each section of the site by **what it does**, then
apply the matching recipe. Keep the section's content, order, ids, headings levels and links; change
layout, classes and decoration. When a section fits no recipe, apply the general rules: tag above a
large heading, muted lead, generous whitespace, soft floating cards, buttons last.

Motion column = the `data-lm` effect for each part (skip if the section is not animated).

| Section | Layout in this style | Motion |
|---|---|---|
| **Header / nav** | white (or canvas) bar, sticky, light blur; logo at the start, links next to it, one outlined pill button at the end; no heavy borders | none (never hide navigation) |
| **Hero** | 2 columns on desktop (text ½, visual ½), stacked on mobile. Small coloured tag → huge bold heading (2–3 lines) → muted lead → black pill + outlined pill → small note. Visual = the site's own image/product, or 2–4 floating cards built from content already on the page (`.lm-float` with coloured bars), a dot grid and one hand-drawn loop | tag/heading/lead `text`, visual cards `rise`, buttons `cta` |
| **Logos / trust / stats strip** | one quiet row between hairlines: short label on one side, items in a row (logos greyed, or icon + title + one line); wraps to 2 columns on mobile | items `text` |
| **Steps / how it works / testimonials (2–4 items)** | heading block on one side (or above), items as pastel cards (yellow, cyan, peach), middle card raised on desktop | heading `text`, cards `tilt` with different `--lm-rot`/`--lm-dx` |
| **Features (2+ blocks)** | alternating rows: visual on one side, text on the other; every second row on a full-bleed `--lm-band`; tag (alternate tag colours) → h3 → lead; visual = the site's image framed in `.lm-phone` or a floating card | text parts `text`, visual `grow` |
| **Feature grid (many small items)** | 3-col grid of white cards with soft shadow, icon in a soft tinted square | cards `rise` |
| **Pricing** | text column + a soft pastel board (`--lm-radius-lg`) holding white plan cards; one small accent icon tile overlapping a corner | board/cards `rise`, icon tile `grow`, buttons `cta` |
| **FAQ** | `--lm-mist` background, white rounded cards, chevron in a soft circle, native `<details>` | list `rise` as one block |
| **Contact / forms** | white card, inputs with 1px line borders and 12px radius, black pill submit | form block `rise` (never hide fields individually) |
| **Blog / list pages** | white cards with image top, tag, bold title, muted excerpt | cards `rise` |
| **Text / legal pages** | narrow column (~48rem), large title in display font, prose 17px/28px, links in `accent-deep` | title block only `text` |
| **Final CTA** | full-bleed `--lm-night` band, centred bold heading, muted line, accent pill buttons, 2–3 big geometric shapes in `--lm-night-card` | content `dark`, buttons `cta` |
| **Footer** | continues the night band (or quiet canvas if there is no dark CTA); logo + one line, link row, small print; legal/cancel/contact links stay visible | none |
| **One micro-interaction (optional)** | in a feature visual: a list row lifted (`translate`, `scale(1.04)`, float shadow) with a check tile popping at its corner | row `lift`, check `pop` (delay ~500 ms) |

## Rules that keep it faithful

- One accent colour plus the two tag colours. No new gradients except the soft accent → accent-deep on the small check/icon tiles.
- Buttons: pill, black primary, outlined secondary; on dark, accent fill with ink text.
- Never invent content: no fake testimonials, logos, stats, prices or names. Mockups use text that is already on the page, or neutral placeholder bars without words.
- Images stay the user's images. Frame them; don't replace them with stock.
- Keep semantic structure: one h1, heading levels as before, landmarks, `alt` texts unchanged.
- RTL and LTR: use logical properties (`margin-inline`, `inset-inline-start`, `ps-*`/`pe-*`); "start" is right in Hebrew.
- Mobile first: every 2-column layout stacks, big headings clamp down, nothing causes horizontal scroll at 320px; decorations that could overflow are hidden below `md`.
