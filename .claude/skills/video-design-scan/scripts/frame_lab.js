/* ==========================================================================
   FrameLab: freeze any <video> on a page, capture frames at a fixed step,
   continue or refine later, and measure scroll and motion between frames.
   Inject the whole file with a page-script tool (javascript_tool), then call
   window.FrameLab.* in later calls. Everything stays in page memory unless a
   local harness is present (FrameLab.save*), so nothing leaves the machine.

   Quick tour (each line is one javascript_tool call):
     FrameLab.find()                         -> which video, size, duration, readable?
     FrameLab.focus()                        -> pause + show it full-window on black
     await FrameLab.capture({step: 1})       -> coarse pass, one frame per second
     await FrameLab.capture({step: 0.1})     -> dense pass (merges with earlier frames)
     await FrameLab.capture({from: 4.2, to: 5, step: 0.04})  -> refine one moment
     FrameLab.autoCrop()                     -> find the moving content area
     FrameLab.analyze()                      -> per-step scroll + leftover motion table
     FrameLab.segments()                     -> scroll bursts, motion windows, cuts
     FrameLab.sheet({from: 4, to: 6})        -> contact sheet overlay -> screenshot it
     await FrameLab.colors(5, [[640,300]])   -> exact colours at full resolution
     FrameLab.palette()                      -> dominant colours across frames
     FrameLab.restore()                      -> put the video back where it was
   ========================================================================== */
(function () {
  "use strict";
  if (window.FrameLab && window.FrameLab.version) return; // already injected

  var L = {
    version: "1.0",
    video: null,
    frames: [],          // [{t, canvas}] sorted by t; capture() merges new passes in
    W: 400, H: 0,        // analysis frame size (H follows the video aspect)
    crop: null,          // {x, y, w, h} in analysis-frame pixels; null = whole frame
    cursor: 0,           // where the last capture stopped, so a new pass can continue
    mode: "canvas",      // "canvas" (pixels readable) or "screenshot" (tainted / DRM)
    _home: null,
    _results: null
  };

  function hex(r, g, b) {
    return "#" + [r, g, b].map(function (n) { return Math.round(n).toString(16).padStart(2, "0"); }).join("");
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /**
   * Pick the video to scan. Pages often hold many (feeds, "more like this" previews), so:
   *   find()                    -> the one with the most area visible in the viewport (DOM order breaks ties)
   *   find({duration: 13.9})    -> the one whose length is closest (read it off the player: "0:13")
   *   find({index: 2})          -> candidate #2 from the list this call returns
   *   find("#player video")     -> a CSS selector
   * Always compare chosen.duration with the length the player shows before capturing.
   */
  L.find = function (o) {
    o = typeof o === "string" ? { selector: o } : (o || {});
    var list = Array.prototype.slice.call(document.querySelectorAll(o.selector || "video"));
    // Same-origin iframes too (cross-origin iframes must be opened as their own page).
    Array.prototype.forEach.call(document.querySelectorAll("iframe"), function (f) {
      try { list = list.concat(Array.prototype.slice.call(f.contentDocument.querySelectorAll("video"))); } catch (e) {}
    });
    if (!list.length) return { found: 0, hint: "no <video> here: open the player page itself, or the embed URL of a cross-origin iframe" };
    var cands = list.map(function (v, i) {
      var r = v.getBoundingClientRect();
      var vis = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      return { v: v, dom: i, visible: Math.round(vis), w: v.videoWidth, h: v.videoHeight, duration: +(v.duration || 0).toFixed(2), playing: !v.paused };
    });
    cands.sort(function (a, b) { return (b.visible - a.visible) || (a.dom - b.dom); });
    var pick = cands[0];
    if (o.index != null && cands[o.index]) pick = cands[o.index];
    // By length: closest duration wins; same length (a preview and its large view) -> higher resolution.
    else if (o.duration) pick = cands.slice().sort(function (a, b) { return (Math.round(Math.abs(a.duration - o.duration)) - Math.round(Math.abs(b.duration - o.duration))) || (b.w - a.w); })[0];
    L.video = pick.v; L.frames = []; L.crop = null; L.cursor = 0; L._results = null; L.srcW = 0;
    var v = L.video;
    L.H = v.videoWidth ? Math.round(L.W * v.videoHeight / v.videoWidth) : 300;
    return {
      found: list.length,
      chosen: { index: cands.indexOf(pick), w: v.videoWidth, h: v.videoHeight, duration: v.duration, t: v.currentTime, paused: v.paused, src: (v.currentSrc || "").slice(0, 80) },
      candidates: cands.slice(0, 8).map(function (c, i) { return i + ": " + c.w + "x" + c.h + " " + c.duration + "s visible=" + c.visible + (c.playing ? " playing" : ""); }),
      readable: L.readable(),
      check: "compare chosen.duration with the length shown on the player; switch with find({duration}) or find({index})",
      tip: v.videoWidth && v.videoWidth < 900 ? "low resolution: look for an enlarge / HD / fullscreen control first, then call find() again" : undefined
    };
  };

  /** Can we read pixels? False for DRM or cross-origin media without CORS. */
  L.readable = function () {
    try {
      var c = document.createElement("canvas"); c.width = 8; c.height = 8;
      var x = c.getContext("2d"); x.drawImage(L.video, 0, 0, 8, 8); x.getImageData(0, 0, 1, 1);
      L.mode = "canvas"; return true;
    } catch (e) { L.mode = "screenshot"; return false; }
  };

  /** Pause and show the video alone, full window, on black, so screenshots are clean. */
  L.focus = function () {
    var v = L.video; if (!v) return "call find() first";
    v.pause();
    if (!L._home) L._home = { parent: v.parentNode, next: v.nextSibling, style: v.getAttribute("style") || "" };
    v.setAttribute("style", "position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:2147483646;");
    document.body.appendChild(v);
    return "focused";
  };
  L.restore = function () {
    var v = L.video, h = L._home; L.hideSheet();
    if (v && h) { v.setAttribute("style", h.style); h.parent.insertBefore(v, h.next); L._home = null; }
    return "restored";
  };

  /**
   * Browser/screen recordings (MediaRecorder webm) often report duration = Infinity until the
   * end has been read. Seeking far past the end makes the browser find the real duration.
   */
  L.fixDuration = async function () {
    var v = L.video; if (isFinite(v.duration) && v.duration > 0) return v.duration;
    await new Promise(function (resolve) {
      var done = function () { if (isFinite(v.duration)) { v.removeEventListener("durationchange", done); resolve(); } };
      v.addEventListener("durationchange", done);
      v.currentTime = 1e9;
      setTimeout(resolve, 5000);
    });
    v.currentTime = 0;
    return v.duration;
  };

  L.pause = function () { L.video.pause(); return L.video.currentTime; };
  /** Play for a while, then pause again (for players that refuse seeking). */
  L.playFor = async function (ms) { await L.video.play(); await sleep(ms); L.video.pause(); return L.video.currentTime; };

  /** Seek and wait until the frame is ready. Resolves with the real time, or false on timeout. */
  L.seek = function (t) {
    var v = L.video;
    return new Promise(function (resolve) {
      var done = false;
      var to = setTimeout(function () { if (!done) { done = true; resolve(false); } }, 4000);
      v.addEventListener("seeked", function () {
        if (done) return; done = true; clearTimeout(to);
        // Wait for the decoded frame. requestVideoFrameCallback never fires in a hidden or
        // background tab, so race it with a short timer instead of waiting on it alone.
        var settled = false, finish = function () { if (!settled) { settled = true; resolve(v.currentTime); } };
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(finish);
        setTimeout(finish, 120);
      }, { once: true });
      v.currentTime = Math.min(Math.max(0, t), (v.duration || t) - 0.001);
    });
  };

  function grab() {
    var c = document.createElement("canvas"); c.width = L.W; c.height = L.H;
    c.getContext("2d").drawImage(L.video, 0, 0, L.W, L.H);
    return c;
  }

  /**
   * Capture frames from `from` to `to` every `step` seconds. Frames already
   * captured at the same time are kept, so passes can be combined: a coarse
   * pass first, then a dense pass, then a very fine pass around one moment.
   * `from` defaults to where the last capture stopped (continue after a pause).
   */
  L.capture = async function (o) {
    o = o || {};
    var v = L.video; if (!v) return "call find() first";
    if (o.width) { L.W = o.width; L.H = Math.round(L.W * v.videoHeight / v.videoWidth); L.frames = []; }
    if (L.mode !== "canvas" && !L.readable()) return { mode: "screenshot", note: "pixels are not readable (DRM or cross-origin). Use stepTo(t) + a screenshot per step instead." };
    if (!isFinite(v.duration)) await L.fixDuration();
    var step = o.step || 0.1, from = o.from != null ? o.from : L.cursor, to = Math.min(o.to != null ? o.to : v.duration, v.duration);
    var max = o.max || 400, added = 0, fails = 0, t0 = performance.now();
    v.pause();
    for (var t = from; t <= to + 1e-6 && added < max; t = +(t + step).toFixed(4)) {
      var key = +t.toFixed(3);
      if (L.frames.some(function (f) { return Math.abs(f.t - key) < 1e-3; })) continue;
      var ok = await L.seek(key); if (ok === false) { fails++; continue; }
      L.frames.push({ t: key, canvas: grab(), res: v.videoWidth + "x" + v.videoHeight }); added++;
      L.srcW = Math.max(L.srcW || 0, v.videoWidth); // scale for px values: adaptive streams change videoWidth
      L.cursor = key + step;
      if (o.budgetMs && performance.now() - t0 > o.budgetMs) break; // stay under a tool timeout; call again to continue
    }
    L.frames.sort(function (a, b) { return a.t - b.t; });
    L._results = null;
    // Adaptive streams (HLS/DASH: Pinterest, YouTube, Vimeo) change resolution with the element's
    // on-screen size and bandwidth. Mixed resolutions add noise that looks like motion.
    var res = {}; L.frames.forEach(function (f) { res[f.res] = (res[f.res] || 0) + 1; });
    var out = { added: added, fails: fails, total: L.frames.length, nextFrom: +L.cursor.toFixed(3), done: L.cursor > to, size: L.W + "x" + L.H, sourceResolutions: res };
    if (Object.keys(res).length > 1) {
      var minW = Math.min.apply(null, Object.keys(res).map(function (k) { return +k.split("x")[0]; }));
      out.warning = minW < L.W * 1.2
        ? "some frames are below the analysis width: enlarge the viewport, focus(), play through once, drop low frames (FrameLab.frames = FrameLab.frames.filter(f => f.res === best)) and capture again"
        : "mixed source resolutions (adaptive stream; the first segment is often low). Fine for motion analysis; sample colours and type only from the highest-resolution frames";
    }
    return out;
  };

  /** Screenshot mode: go to a time and leave the frame on screen. */
  L.stepTo = async function (t) { var r = await L.seek(t); L.cursor = t; return r; };

  function gray(c, cr) {
    var d = c.getContext("2d").getImageData(cr.x, cr.y, cr.w, cr.h).data, g = new Float32Array(cr.w * cr.h);
    for (var i = 0; i < g.length; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    return g;
  }

  /** Find the region that changes over time (drops letterbox, presentation frames, static borders). */
  L.autoCrop = function (thr) {
    var fr = L.frames; if (fr.length < 3) return "capture first";
    var full = { x: 0, y: 0, w: L.W, h: L.H }, n = fr.length, idx = [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor(3 * n / 4), n - 1];
    var gs = idx.map(function (i) { return gray(fr[i].canvas, full); });
    var x0 = L.W, y0 = L.H, x1 = 0, y1 = 0; thr = thr || 6;
    for (var y = 0; y < L.H; y += 2) for (var x = 0; x < L.W; x += 2) {
      var p = y * L.W + x, mn = 255, mx = 0;
      gs.forEach(function (g) { mn = Math.min(mn, g[p]); mx = Math.max(mx, g[p]); });
      if (mx - mn > thr) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    if (x1 <= x0) return "nothing moves";
    L.crop = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; L._results = null;
    var s = (L.srcW || L.video.videoWidth) / L.W;
    return { crop: L.crop, inVideoPixels: { x: Math.round(x0 * s), y: Math.round(y0 * s), w: Math.round(L.crop.w * s), h: Math.round(L.crop.h * s) } };
  };
  L.setCrop = function (c) { L.crop = c; L._results = null; return c; };

  /**
   * For each pair of consecutive frames: the vertical (dy) and horizontal (dx)
   * shift that best aligns them (= scrolling / panning), the leftover
   * difference after that shift (= real animation), and where it happened on
   * a 4x3 grid. Shifts are reported in VIDEO pixels.
   */
  L.analyze = function (o) {
    o = o || {};
    var fr = L.frames; if (fr.length < 2) return "capture first";
    var cr = L.crop || { x: 0, y: 0, w: L.W, h: L.H }, W = cr.w, H = cr.h, maxS = o.maxShift || Math.round(H * 0.35), sc = (L.srcW || L.video.videoWidth) / L.W;
    var gs = fr.map(function (f) { return gray(f.canvas, cr); }), out = [];
    function cost(a, b, dx, dy) {
      var s = 0, n = 0;
      for (var y = 0; y < H; y += 2) { var ya = y + dy; if (ya < 0 || ya >= H) continue;
        for (var x = 0; x < W; x += 3) { var xa = x + dx; if (xa < 0 || xa >= W) continue; s += Math.abs(b[y * W + x] - a[ya * W + xa]); n++; } }
      return n > (W * H) / 30 ? s / n : 1e9;
    }
    for (var k = 1; k < fr.length; k++) {
      var a = gs[k - 1], b = gs[k], best = 1e9, bdy = 0, bdx = 0;
      for (var dy = -maxS; dy <= maxS; dy++) { var c = cost(a, b, 0, dy); if (c < best) { best = c; bdy = dy; } }
      if (o.horizontal) for (var dx = -Math.round(W * 0.3); dx <= Math.round(W * 0.3); dx++) { var c2 = cost(a, b, dx, bdy); if (c2 < best) { best = c2; bdx = dx; } }
      var raw = cost(a, b, 0, 0), grid = [];
      for (var gy = 0; gy < 3; gy++) for (var gx = 0; gx < 4; gx++) {
        var s = 0, n = 0, yy0 = Math.floor(gy * H / 3), yy1 = Math.floor((gy + 1) * H / 3), xx0 = Math.floor(gx * W / 4), xx1 = Math.floor((gx + 1) * W / 4);
        for (var y = yy0; y < yy1; y += 2) { var ya = y + bdy; if (ya < 0 || ya >= H) continue;
          for (var x = xx0; x < xx1; x += 2) { var xa = x + bdx; if (xa < 0 || xa >= W) continue; s += Math.abs(b[y * W + x] - a[ya * W + xa]); n++; } }
        grid.push(n ? Math.round(s / n * 10) / 10 : 0);
      }
      out.push({ t: fr[k].t, dt: +(fr[k].t - fr[k - 1].t).toFixed(3), dy: Math.round(bdy * sc), dx: Math.round(bdx * sc), raw: +raw.toFixed(2), resid: +best.toFixed(2), grid: grid });
    }
    L._results = out;
    // Compact text: time | scroll px | leftover | hot cells (0..11, row-major, 0 = top-left)
    var thr = o.hot || 3;
    return out.map(function (r) {
      var hot = r.grid.map(function (g, i) { return g > thr ? i : null; }).filter(function (x) { return x !== null; }).join(".");
      return r.t.toFixed(2) + "|" + r.dy + (r.dx ? "," + r.dx : "") + "|" + r.resid + "|" + hot;
    }).join(" ; ");
  };

  /**
   * Group the analysis into: scroll bursts (start, end, peak speed, distance,
   * decay ratio per step), motion windows (leftover change not explained by
   * scrolling) and cuts (frames that do not match at all).
   */
  L.segments = function (o) {
    o = o || {};
    var r = L._results || (L.analyze(o), L._results); if (!r) return "analyze first";
    // motion: a window must reach `motion` somewhere, and is then widened while the leftover stays
    // above `low`, so eased starts and soft endings count toward the duration (a single high
    // threshold cut an 0.8 s cubic ease-out down to 0.3 s in testing).
    var cutThr = o.cut || 25, motThr = o.motion || 2, low = o.low || 0.5, bursts = [], motion = [], cuts = [], cur = null;
    r.forEach(function (x) {
      if (x.resid > cutThr) { cuts.push(x.t); }
      var moving = Math.abs(x.dy) > 0 || Math.abs(x.dx) > 0;
      if (moving && x.resid <= cutThr) {
        if (!cur) cur = { start: +(x.t - x.dt).toFixed(2), speeds: [] };
        cur.speeds.push(x.dy || x.dx); cur.end = x.t;
      } else if (cur) { bursts.push(cur); cur = null; }
    });
    if (cur) bursts.push(cur);
    var live = function (x) { return x.resid > low && x.resid <= cutThr; }, i = 0;
    while (i < r.length) {
      if (!(r[i].resid > motThr && r[i].resid <= cutThr)) { i++; continue; }
      var a = i, b = i;
      while (a > 0 && live(r[a - 1])) a--;
      while (b < r.length - 1 && live(r[b + 1])) b++;
      var cells = {}, peak = 0;
      for (var k = a; k <= b; k++) {
        peak = Math.max(peak, r[k].resid);
        r[k].grid.forEach(function (g, j) { if (g > Math.max(low * 2, 1)) cells[j] = 1; });
      }
      motion.push({ start: +(r[a].t - r[a].dt).toFixed(2), end: r[b].t, cells: cells, peak: peak });
      i = b + 1;
    }
    bursts = bursts.map(function (b) {
      var sp = b.speeds.map(Math.abs), pk = Math.max.apply(null, sp), pi = sp.indexOf(pk), tail = sp.slice(pi).filter(function (v) { return v > 0; }), ratios = [];
      for (var i = 1; i < tail.length; i++) if (tail[i - 1] > 4) ratios.push(tail[i] / tail[i - 1]);
      ratios.sort(); var med = ratios.length ? ratios[Math.floor(ratios.length / 2)] : null;
      return { start: b.start, end: b.end, duration: +(b.end - b.start).toFixed(2), peakPerStep: pk, peakAt: +(b.start + (pi + 1) * (r[0].dt)).toFixed(2), distance: sp.reduce(function (a, c) { return a + c; }, 0) * Math.sign(b.speeds[0]), decayPerStep: med && +med.toFixed(2), speeds: b.speeds };
    });
    // Leftover during or just after a scroll is often residue of sub-pixel scrolling (shifts
    // below one analysis pixel round to 0), not animation. Flag it; confirm on a contact sheet.
    motion = motion.map(function (m) {
      var near = bursts.some(function (bu) { return m.start < bu.end + 0.6 && m.end > bu.start; });
      var out = { start: m.start, end: m.end, duration: +(m.end - m.start).toFixed(2), cells: Object.keys(m.cells).join("."), peak: +m.peak.toFixed(2) };
      if (near) out.check = "during/after scrolling: may be scroll residue, confirm on a contact sheet";
      return out;
    });
    return { step: r[0].dt, bursts: bursts, motion: motion, cuts: cuts };
  };

  /** Contact sheet: a grid of frames with time labels, drawn over the page. Screenshot it, then hideSheet(). */
  L.sheet = function (o) {
    o = o || {};
    var cols = o.cols || 5, rows = o.rows || 3, fr = L.frames.filter(function (f) { return f.t >= (o.from || 0) - 1e-6 && f.t <= (o.to != null ? o.to : 1e9) + 1e-6; });
    var every = o.every || Math.max(1, Math.ceil(fr.length / (cols * rows))); fr = fr.filter(function (_, i) { return i % every === 0; }).slice(0, cols * rows);
    var cr = o.crop === false ? { x: 0, y: 0, w: L.W, h: L.H } : (L.crop || { x: 0, y: 0, w: L.W, h: L.H }), pad = 6;
    var cv = document.getElementById("__framelab_sheet");
    if (!cv) { cv = document.createElement("canvas"); cv.id = "__framelab_sheet"; document.body.appendChild(cv); }
    cv.width = cols * (cr.w + pad); cv.height = rows * (cr.h + pad);
    cv.setAttribute("style", "position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#222;z-index:2147483647;");
    var x = cv.getContext("2d"); x.fillStyle = "#222"; x.fillRect(0, 0, cv.width, cv.height);
    fr.forEach(function (f, i) {
      var px = (i % cols) * (cr.w + pad), py = Math.floor(i / cols) * (cr.h + pad);
      x.drawImage(f.canvas, cr.x, cr.y, cr.w, cr.h, px, py, cr.w, cr.h);
      x.fillStyle = "#e00"; x.font = "bold " + Math.max(14, Math.round(cr.h / 10)) + "px sans-serif"; x.fillText(f.t.toFixed(2), px + 6, py + Math.max(16, Math.round(cr.h / 9)));
    });
    return { shown: fr.map(function (f) { return f.t; }), grid: cols + "x" + rows, every: every };
  };
  L.hideSheet = function () { var cv = document.getElementById("__framelab_sheet"); if (cv) cv.remove(); return "hidden"; };

  /** Exact colours at full video resolution: points in VIDEO pixels, 5x5 average. */
  L.colors = async function (t, points) {
    var v = L.video; await L.seek(t);
    var c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
    var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(v, 0, 0);
    return points.map(function (p) {
      var d = x.getImageData(Math.max(0, p[0] - 2), Math.max(0, p[1] - 2), 5, 5).data, r = 0, g = 0, b = 0, n = d.length / 4;
      for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      return { at: p, hex: hex(r / n, g / n, b / n) };
    });
  };

  /** Dominant colours across the captured frames (inside the crop), with their share. */
  L.palette = function (o) {
    o = o || {};
    var cr = L.crop || { x: 0, y: 0, w: L.W, h: L.H }, hist = {}, total = 0, fr = L.frames, every = Math.max(1, Math.floor(fr.length / (o.frames || 12)));
    fr.filter(function (_, i) { return i % every === 0; }).forEach(function (f) {
      var d = f.canvas.getContext("2d").getImageData(cr.x, cr.y, cr.w, cr.h).data;
      for (var i = 0; i < d.length; i += 16) {
        var k = (d[i] >> 3) + "," + (d[i + 1] >> 3) + "," + (d[i + 2] >> 3);
        var e = hist[k] || (hist[k] = { n: 0, r: 0, g: 0, b: 0 }); e.n++; e.r += d[i]; e.g += d[i + 1]; e.b += d[i + 2]; total++;
      }
    });
    var list = Object.keys(hist).map(function (k) { var e = hist[k]; return { hex: hex(e.r / e.n, e.g / e.n, e.b / e.n), share: e.n / total }; });
    list.sort(function (a, b) { return b.share - a.share; });
    // Merge near-duplicates so anti-aliasing does not crowd out real accents.
    var merged = [];
    list.forEach(function (c) {
      var rgb = [1, 3, 5].map(function (i) { return parseInt(c.hex.substr(i, 2), 16); });
      var near = merged.find(function (m) { return Math.abs(m.rgb[0] - rgb[0]) + Math.abs(m.rgb[1] - rgb[1]) + Math.abs(m.rgb[2] - rgb[2]) < (o.merge || 36); });
      if (near) near.share += c.share; else merged.push({ hex: c.hex, rgb: rgb, share: c.share });
    });
    var sat = function (m) { var mx = Math.max.apply(null, m.rgb), mn = Math.min.apply(null, m.rgb); return mx ? (mx - mn) / mx : 0; };
    return {
      dominant: merged.slice(0, o.top || 10).map(function (m) { return m.hex + " " + (m.share * 100).toFixed(1) + "%"; }),
      accents: merged.filter(function (m) { return sat(m) > 0.35 && m.share > 0.0008; }).slice(0, 8).map(function (m) { return m.hex + " " + (m.share * 100).toFixed(2) + "%"; })
    };
  };

  /** Harness mode only (local server): save a contact sheet or a frame as PNG to disk. */
  L.saveSheet = async function (name) {
    var cv = document.getElementById("__framelab_sheet"); if (!cv) return "draw a sheet first";
    return L._post(name || "sheet.png", cv.toDataURL("image/png"));
  };
  L.saveFrame = async function (t, name) {
    await L.seek(t); var v = L.video, c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d").drawImage(v, 0, 0);
    return L._post(name || ("frame-" + t.toFixed(2) + ".png"), c.toDataURL("image/png"));
  };
  L.saveJSON = async function (name, data) { return L._post(name, "data:application/json;base64," + btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2))))); };
  L._post = async function (name, dataUrl) {
    var res = await fetch("/__save", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: name, data: dataUrl }) });
    return res.ok ? await res.text() : "save failed: " + res.status + " (only works in the local harness)";
  };

  window.FrameLab = L;
})();
"FrameLab ready";
