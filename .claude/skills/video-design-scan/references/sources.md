# Getting to the video

The whole method runs on one thing: a `<video>` element in a page the agent can script. Every source
below is a different way of reaching that state. Pick the first row that fits.

| Source | Route |
|---|---|
| Link to a page with a player (Pinterest, Dribbble, Behance, product sites, X, LinkedIn) | Claude in Chrome (uses the user's sign-ins) or the built-in browser → open the page → inject FrameLab |
| Page behind a login the user has | Claude in Chrome, so the user's own session works |
| YouTube / Vimeo watch page | open the watch page itself (the video element is in-page) → inject. Pixels are usually not readable (cross-origin) → screenshot mode |
| Embedded player in a cross-origin iframe | open the iframe's `src` URL in its own tab, then inject there |
| Uploaded / local file (mp4, webm, mov) | `scripts/serve.py --video <file> --out <dir>` → open the harness URL in a browser tool. FrameLab is preloaded, pixels are always readable, frames can be saved to disk |
| Direct file URL (…/clip.mp4) | open it in the browser tab (Chrome wraps it in a player page), inject. If pixels aren't readable, download nothing; ask the user to save the file and use the harness |
| Screen recording / GIF | ask for the original mp4/webm/mov (screen recorders save one) and use the harness. A GIF does not play in `<video>`, so FrameLab can't seek it |
| DRM streaming (Netflix, Disney+, Apple TV) | not possible: frames come out black. Say so and stop |

## Browser specifics

- **Claude in Chrome**: load the tools in one ToolSearch call (tabs_context, tabs_create, navigate,
  computer, javascript_tool, read_page). Work in a new tab, close it at the end.
- **Built-in browser**: `preview_start` with a `url`, or with a launch-config entry for the local
  harness. Same javascript tool.
- **Injecting FrameLab**: read `scripts/frame_lab.min.js` and pass its full text as one
  `javascript_tool` call. It ends with `"FrameLab ready"` and is idempotent; after a page reload
  it is gone and must be injected again. Fetching it from the local harness does not work on
  third-party pages (CSP / private-network rules block localhost), so paste it.
- **Hidden panes**: capture still works when the browser tab is not on screen (FrameLab does not
  wait on frame callbacks that hidden tabs never fire), but a visible tab is faster.
- **Tool timeouts**: one javascript call may time out around 45 s. Capture in chunks with
  `budgetMs: 25000`; each call returns `nextFrom` and `done`, and the next call continues from there
  (FrameLab remembers its cursor). Never run a loop that can exceed the timeout.
- **Zoomed-out pages / odd device-pixel ratios**: don't map screenshot pixels to video pixels by
  hand. Use FrameLab coordinates (analysis frame or video pixels), or `focus()` the video first.

## Getting the best frames

0. Make the viewport large (≈1600×1000). Adaptive streams (Pinterest, YouTube, Vimeo) choose
   quality by the player's size: in a 576px-wide pane the same pin played at 240–480px, at
   1600px it reached 1280px.
1. Look for the player's "enlarge", "HD", "fullscreen" or "larger view" control before capturing;
   many sites (Pinterest included) serve a 480p preview and a 1280p+ file only in the large view.
   Click it, then `find()` again and check `chosen.w`. Player controls are often covered by an
   invisible slider, so a pointer click is refused; find the control by its label and click it
   from script (Pinterest: `[aria-label="הגדלה"]` / "Enlarge", a `div`, `.click()`).
2. `focus()` pauses the video and shows it alone on black: clean screenshots, no UI on top.
3. If `readable` is false you are in **screenshot mode**: `stepTo(t)` + screenshot for each time
   you need. No automatic analysis; keep steps coarser (0.25–0.5 s) and compare screenshots by eye.

## Pause and continue

- Every capture pauses the video first and seeks frame by frame, so playback state never matters.
- `capture()` without `from` continues where the last one stopped (`nextFrom`).
- Passes merge: run a coarse pass, then dense, then a very fine pass (0.04 s ≈ every frame at 25 fps)
  only around moments that need it. Frames already captured are skipped.
- For players that ignore seeking, use `playFor(ms)` then screenshot, repeatedly.
