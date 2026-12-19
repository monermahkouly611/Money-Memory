# Output: the design spec

Write it in the user's language. Save it where the user keeps design docs (e.g.
`design/<name>/README.md`); if there is no such place, put it in the working folder and say where.
Keep the measured numbers; they are the point of the scan.

```markdown
# <Name>: design and motion spec from video

Source: <URL or file>, <duration> s, <w×h>, scanned <date>
Method: <coarse 1 s + dense 0.1 s (+ fine 0.04 s around …)>, <N> frames, <canvas|screenshot> mode
Crop: <presentation frame removed? region in video px>

## What the video shows
2–4 lines: content type, sections seen in order, cuts.

## Palette
| Role | Hex | Sampled at | Notes (contrast, adjusted?) |

## Typography
| Use | Style seen | Candidate fonts | Size / weight / tracking |

## Layout and components
Bullets: grid, spacing rhythm, buttons, cards, tags, decorations, imagery.

## Motion
### Scrolling
| Measure | Value | How measured |
(peak speed, decay per 0.1 s, glide duration, distance per gesture, recommended setting)

### Entrances and transitions
| Element / section | Effect | Start → end (s) | Duration | Easing | Order / stagger | Confidence |

### Micro-interactions
| What | Sequence | Timing | Confidence |

## Confidence and gaps
- Measured: …
- Seen in frames: …
- Inferred / not measurable: …
- Corrections to earlier impressions, if any.

## Not to copy
Brand names, logos, illustrations, photos and copy from the video. Only style and motion.

## Contact sheets
List of saved images (harness mode) or "screenshots in the conversation".
```

Also return a short summary in chat: the 5–8 most important findings, with numbers.
