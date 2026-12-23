# Money Memory: themes and motion spec

Source: owner request of 23 Dec 2026. Screens are designed in Google Stitch (project "Money Memory Israeli Finance App"); the live animated reference is the "Money Memory – animated design preview" artifact.

## Themes

Three themes, each in light and dark. **Sage calm is the default.** The user changes theme and mode in Account > Appearance (Light / Dark / System). Every screen uses theme tokens only, never fixed colors, so one layout works in all six combinations.

| Token | A · Sage calm (default) | B · Refined green | C · Soft purple |
|---|---|---|---|
| bg | #F7F5F0 / dark #1C2321 | #F1F7F4 / #12201A | #F5F3FF / #17142B |
| surface | #FFFFFF / #242D2A | #FFFFFF / #1A2B23 | #FFFFFF / #211D3B |
| primary | #7FA58A / #8FB79A | #2E7D5B / #5FB88C | #6C5CE7 / #9B8CFF |
| accent | #F2B8A2 / #E8A890 | #B8D86B / #C3DE80 | #FFB4A2 / #FFB4A2 |
| danger | #D98C84 / #E39A92 | #D2786F / #E48A80 | #E07E86 / #F0959C |

The exact values used in the app are in `apps/mobile/src/theme.ts`. `accent` there is darker than the primary above, because it is also used for text and buttons and must reach 4.5:1.

Built so far: screen entry, press, count-up, chart and bar growth, tab icon, "Paid" stamp with Undo, reduce motion. Not built yet: slide between screens, skeleton loading, bottom sheet, confetti, field shake, haptics.

Rules:
- Dark mode is slate, never pure black. No saturated reds; "late" uses a soft danger tone with a text label, never color alone.
- Text and its background keep at least 4.5:1 contrast in every theme (WCAG AA, IS 5568). Where a pastel primary is too light for text, text uses `primaryInk` (a darker shade of the same hue).
- Amounts use tabular figures, isolated left-to-right inside RTL text.

## Motion

Durations: fast 160 ms (press), medium 320 ms (state change, page), slow 600 ms (entry, charts). Easing: ease-out `cubic-bezier(.22,1,.36,1)`; spring for things that pop (checkmark, tab icon, FAB).

| Moment | Animation |
|---|---|
| Screen change | Cross-fade + 24 px slide in reading direction (RTL aware), 320 ms |
| Screen entry | Cards rise 14 px and fade in, staggered 70 ms |
| Tab bar | Highlight pill slides to the active tab (spring); icon lifts 2 px and scales 1.1 |
| Press | Cards and buttons scale to 0.97, spring back; light haptic on key actions |
| Numbers | Count up from 0 over 1.1 s (balance, totals) |
| Charts | Line draws itself, area fades in; donut segments grow one after another; goal ring fills |
| Mark paid | Circle fills, checkmark draws, card shrinks out; toast "Marked paid" with Undo (4 s) |
| Add (+) | FAB rotates to ×; bottom sheet slides up over a dimmed backdrop; keypad keys pop |
| Save | Button shows a spinner, then the sheet closes and a success toast drops in |
| Invalid input | Field shakes 380 ms and shows the message in the user's language |
| Loading | Skeleton rows with a soft shimmer, then rows slide in |
| Empty state | Calm illustration that floats gently, one-line message, one action |
| Goal reached | Short confetti burst, once |
| Code entry | Each digit box lifts and tints as it fills |

Accessibility: when the device has "Reduce motion" on, all of the above become instant changes (no slides, count-ups or confetti); meaning never depends on motion. Animations run on the native driver where possible so scrolling stays at 60 fps.
