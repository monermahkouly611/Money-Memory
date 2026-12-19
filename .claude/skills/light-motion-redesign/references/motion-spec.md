# Motion spec

Measured from the reference video: one frame every 0.1 s, scroll offset computed per frame, and the
motion left over after removing the scroll studied frame by frame. Values below are the video's;
the user can change them in the questionnaire.

## Between sections

| What | Video value | Setting |
|---|---|---|
| Scroll glide | speed drops ~25% every 0.1 s, glide ends ≈1.3 s after a wheel gesture | Lenis `duration: 2` with exponential ease-out (≈29% per 0.1 s) → `smoothDuration` |
| One gesture moves | ≈80–88% of the viewport (one section) | not set: depends on the user's wheel |
| Section starts entering | ≈0.5 s into the scroll, when its top reaches the lower third | `trigger: 0.3` (fraction from the bottom) |
| Wait after entering | none | `--lm-section-delay: 0ms` |

## Inside a section

| Effect (`data-lm=`) | Movement | Duration | Typical use |
|---|---|---|---|
| `text` | opacity 15% → 100%, rises 24px | 800 ms | tag, heading, paragraph |
| `rise` | opacity 0 → 1, rises 40px | 800 ms | cards, panels, whole blocks |
| `grow` | scale 0.5 → 1 from bottom centre, fades in | 900 ms | phone/mockup/visual |
| `tilt` | arrives rotated (`--lm-rot`, ±11°–20°) and offset (`--lm-dx`), settles | 850 ms | 3 pastel cards |
| `cta` | small grey pill → own colour and size, +250 ms after the rest | 600 ms | buttons |
| `dark` | rises out of darkness (brightness 0.3 → 1) | 900 ms | content of the dark CTA band |
| `lift` + `pop` | a list row lifts into a floating card, then a check pops with overshoot | 700 + 520 ms | one micro-interaction per page, max |

Order inside a section: tag → heading → body → visual (parallel) → buttons last.
Elements stagger by `--lm-stagger` (80 ms) in DOM order; the runtime numbers them (`--lm-i`).
Easing: `cubic-bezier(0.16, 1, 0.3, 1)` everywhere, `cubic-bezier(0.34, 1.56, 0.64, 1)` for the pop.

Suggested tilt values for three cards: `--lm-rot:-14deg; --lm-dx:-28px` · `11deg; 0` · `19deg; 36px`.

## Tempo presets (questionnaire → settings)

| Answer | `--lm-speed` | `--lm-stagger` | `--lm-cta-delay` |
|---|---|---|---|
| As in the video | 1 | 80ms | 250ms |
| Faster | 0.75 | 60ms | 180ms |
| Slower | 1.25 | 110ms | 320ms |

| Transition answer | `trigger` | `smoothScroll` / `smoothDuration` | `--lm-section-delay` |
|---|---|---|---|
| As in the video | 0.3 | true / 2 | 0ms |
| Lighter | 0.25 | true / 1.2 | 0ms |
| Native scroll, keep entrances | 0.3 | false | 0ms |

Set the CSS ones once on `:root` (or via `LightMotionConfig.timing`); set per-section exceptions
inline (`style="--lm-stagger:120ms"`).

## Which sections animate

- Every animated section gets `data-lm-section`; sections the user excluded get
  `data-lm-section="off"` (or simply no attributes). Nothing inside an "off" section is ever hidden.
- "No animations" = keep the design, add no `data-lm*` attributes, don't load the runtime, set
  `data-lm-motion="off"` on `<html>` if the files were already added.
- Long legal/text pages: animate only the title block; never hide paragraphs someone is reading.

## Non-negotiables (accessibility and every device)

- Hidden start states exist only under `html.lm-motion-ok`, set inline before paint, and only when
  the visitor did not ask to reduce motion. No JS → everything visible. 4-second fallback.
- Reduced motion → no entrance animations and no smooth scrolling.
- Touch devices → native scrolling (`syncTouch: false`).
- Anchor links must land below a sticky header: use `scroll-margin-top` on targets and let the
  browser/router scroll; don't route anchors through Lenis.
- Nothing animates `width`, `height`, `top` or `left`: only opacity, transform, translate, scale,
  filter, background-color. That keeps it smooth on low-end phones.
- Text never stays below full opacity once its section has entered.
