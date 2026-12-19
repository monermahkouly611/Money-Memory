# Reading the measurements

FrameLab gives numbers; this file is how to turn them into design decisions without fooling
yourself. The biggest risk in this work is describing motion you *imagined* between two frames
as if you had measured it. Label every claim: **measured**, **seen** (visible in consecutive
frames), or **inferred** (a guess from one frame).

## 1. Coarse pass (1 frame per second)

Purpose: what is in the video, where it cuts, which parts are worth a dense pass. Look at the
coarse contact sheet first. Note: content type (website scroll, app UI, motion graphic, product
shot), cuts, intro/outro, presentation framing (a page shown inside a device or card on a
background: that frame is **not** part of the design — `autoCrop()` removes it).

## 2. Dense pass (0.1 s) and `analyze()`

Each row: `time | scroll px | leftover | hot cells`.
- **scroll px** (`dy`; `dx` with `{horizontal:true}`): how far the content moved between the two
  frames, in video pixels. Non-zero runs = scrolling or panning.
- **leftover** (`resid`): difference still there after removing the scroll. Near 0 = only
  scrolling. 2–10 = something animated. Very high (> 25) = a cut or a full-screen transition.
- **hot cells**: where the leftover is, on a 4×3 grid (0 top-left … 11 bottom-right).

`segments()` groups this into scroll bursts, motion windows and cuts. A motion window marked
`check` overlaps or follows a scroll burst: scrolling by less than one analysis pixel per step
rounds to 0 and leaves residue that looks like motion. Confirm such windows on a contact sheet
before reporting them as animation (in testing, both such windows were pure scroll residue).

## 3. Scroll behaviour (from bursts)

- Ramp-up: steps from start to `peakAt`. ≤ 0.2 s means a wheel/trackpad gesture with smoothing.
- **Decay per step** (`decayPerStep`, median ratio of consecutive speeds after the peak):
  constant ratio ⇒ exponential ease-out (inertia). For a Lenis-style
  `easing = 1 − 2^(−10t)` the duration that reproduces a ratio `r` per 0.1 s is
  **D = 1 / log2(1/r)** seconds (r 0.75 → 2.4 s, 0.71 → 2.0 s, 0.56 → 1.2 s).
  Ratios that fall faster and faster ⇒ a fixed-duration tween; read the total burst duration.
- Distance per burst ÷ content height ≈ how much one gesture scrolls (one section per gesture
  suggests scroll snapping or a designed pace).
- Report the decay curve you measured next to the one you recommend, and check it again after
  building (measure the built page the same way).

## 4. Element motion (from motion windows + contact sheets)

For each motion window, draw a contact sheet of exactly that window
(`sheet({from, to})`, 15 frames) and screenshot it. Then, per element:
- **start / end**: first frame it differs from rest, first frame it stops changing → duration.
- **what changes**: opacity (faint → solid), position (direction, distance relative to its size),
  scale (size in first vs last frame), rotation, colour (e.g. a button going grey → filled), clip.
- **order**: which element starts first → stagger = difference in start times.
- **easing shape**: progress at 25% of the duration. ≈ 25% linear · ≈ 58% cubic ease-out ·
  ≈ 80% expo ease-out · < 20% ease-in. Need ≥ 6 frames inside the motion; otherwise run a fine
  pass (`capture({from, to, step: 0.04})`) or say "ease-out, shape not measurable".
- **measuring the curve precisely**: run a fine pass over the motion
  (`capture({from, to, step: 0.04})`), then track one pixel inside the moving element with
  `colors(t, [[x, y]])` every 0.04–0.08 s. For a fade, progress = (start colour − colour) /
  (start − end), per channel. For a move, use a pixel on the element's edge, or contact sheets.
  This found a known 0.8 s cubic ease-out as 3.70 → 4.45 s with ~50% progress at a quarter of
  the duration, in testing. The `motion` windows from `segments()` slightly undercount soft
  endings (the last ~10% sits below the noise floor); prefer this pixel track for durations.
- **trigger**: where on screen the element's section was when it started (e.g. "top at the lower
  third") — read it from the frame where motion begins.

## 5. Traps (each one happened in practice)

- **Motion blur at peak scroll speed** looks like a mask or clip on text. Check whether the
  "clip" coincides with the fastest scroll step before calling it a reveal effect.
- **Parallax** claims need proof: the leftover in the hot cells must stay after aligning for the
  scroll. Elements simply in different places in two frames is just scrolling.
- **Frame 0** may be mid-loop or mid-animation (videos loop). Don't describe an intro from it.
- **Fades/crossfades between scenes** give a high leftover over the whole grid: that's an edit,
  not a site transition, unless the video is clearly a screen recording.
- **Compression**: flat areas wobble by 1–3 levels; don't call that motion.
- **Low resolution**: colours of thin text are blended with the background; sample large fills.

## 6. Colours

- `palette()` across frames gives dominant colours with share; `accents` lists saturated ones.
- Confirm each role with `colors(t, points)` on a large flat area at full resolution
  (5×5 average). Video compression shifts colours slightly: round to a clean value only if the
  sample is within ~3 levels.
- Assign roles: page background, surface, text, muted text, accent, tag colours, dark band. Check
  text pairs for contrast (4.5:1) and darken text colours that fail — say that you did.

## 7. Typography and components (by eye, from the sharpest frames)

Use `saveFrame(t)` (harness) or a focused screenshot of the sharpest frames. Describe: type style
(geometric/grotesk/serif, weight, tracking, case), scale (hero size vs body), button shapes,
radii, shadows, card patterns, decorations, layout rhythm. Name candidate fonts as candidates,
and give alternatives that cover the user's language (Hebrew: Rubik/Heebo/Assistant).
