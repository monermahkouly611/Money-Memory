/* ==========================================================================
   Light Motion runtime. Framework-free, no dependencies, ~2 KB.
   - Marks each [data-lm-section] with data-lm-inview once it reaches the
     trigger line (default: lower third of the screen). Marks once, never resets.
   - Numbers the [data-lm] children of each section (--lm-i) so they stagger
     in DOM order, unless an element sets its own --lm-i or --lm-delay.
   - Optional smooth wheel scrolling through Lenis, only if window.Lenis (or
     an injected Lenis class) is present. Off on touch and for reduced motion.

   Usage (plain HTML):
     <script>/* boot snippet from light-motion.boot.js, inline in <head> *\/</script>
     <script src="light-motion.js" defer></script>
   Configure before it loads, all keys optional:
     window.LightMotionConfig = { trigger: 0.3, smoothScroll: true, smoothDuration: 2,
                                  sections: { "#pricing": "off" } };
   In SPAs call window.LightMotion.refresh() after every route change.
   ========================================================================== */
(function () {
  "use strict";
  if (typeof window === "undefined") return;

  var root = document.documentElement;
  var defaults = {
    trigger: 0.3,          // fraction of the viewport, from the bottom, where sections start entering
    smoothScroll: true,    // use Lenis if it is available
    smoothDuration: 2,     // seconds; 2 ≈ the reference video's glide (speed drops ~29% per 0.1 s)
    sections: {},          // { "<css selector>": "off" } turns motion off for matching sections
    timing: {},            // { "--lm-stagger": "60ms", "--lm-speed": "0.8" } overrides on <html>
    Lenis: null            // pass the Lenis class when it is imported as a module
  };
  var cfg = Object.assign({}, defaults, window.LightMotionConfig || {});

  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var observer = null;
  var lenis = null;

  function motionAllowed() {
    return !reduce.matches && root.getAttribute("data-lm-motion") !== "off";
  }

  function applyTiming() {
    Object.keys(cfg.timing || {}).forEach(function (k) {
      root.style.setProperty(k, String(cfg.timing[k]));
    });
  }

  function applySectionSwitches() {
    Object.keys(cfg.sections || {}).forEach(function (sel) {
      if (cfg.sections[sel] !== "off") return;
      document.querySelectorAll(sel).forEach(function (el) {
        el.setAttribute("data-lm-section", "off");
      });
    });
  }

  function numberChildren(section) {
    var i = 0;
    section.querySelectorAll("[data-lm]").forEach(function (el) {
      // An element inside a nested section belongs to that section.
      if (el.closest("[data-lm-section]") !== section) return;
      if (!el.style.getPropertyValue("--lm-i")) el.style.setProperty("--lm-i", String(i));
      i += 1;
    });
  }

  function reveal(section) {
    section.setAttribute("data-lm-inview", "");
  }

  function observe() {
    if (observer) observer.disconnect();
    var sections = document.querySelectorAll("[data-lm-section]:not([data-lm-inview])");
    if (!motionAllowed() || !("IntersectionObserver" in window)) {
      sections.forEach(reveal);
      return;
    }
    var margin = "0px 0px -" + Math.round(cfg.trigger * 100) + "% 0px";
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: margin });

    var line = window.innerHeight * (1 - cfg.trigger);
    sections.forEach(function (section) {
      if (section.getAttribute("data-lm-section") === "off") return;
      numberChildren(section);
      // Already above the trigger line (first screen, or a reload mid-page): show now.
      if (section.getBoundingClientRect().top < line) reveal(section);
      else observer.observe(section);
    });
  }

  function startSmoothScroll() {
    var LenisClass = cfg.Lenis || window.Lenis;
    if (!cfg.smoothScroll || !LenisClass || lenis || !motionAllowed()) return;
    lenis = new LenisClass({
      duration: cfg.smoothDuration,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      syncTouch: false,   // touch scrolling stays native on phones and tablets
      autoRaf: true
    });
  }

  function stopSmoothScroll() {
    if (lenis) { lenis.destroy(); lenis = null; }
  }

  function init() {
    if (window.__lmFallback) { clearTimeout(window.__lmFallback); window.__lmFallback = undefined; }
    applyTiming();
    applySectionSwitches();
    observe();
    startSmoothScroll();
  }

  if (reduce.addEventListener) {
    reduce.addEventListener("change", function () {
      if (reduce.matches) {
        root.classList.remove("lm-motion-ok");
        stopSmoothScroll();
        document.querySelectorAll("[data-lm-section]").forEach(reveal);
      }
    });
  }

  window.LightMotion = {
    init: init,
    /** Call after client-side navigation or after inserting new sections. */
    refresh: function () { applySectionSwitches(); observe(); },
    destroy: function () { if (observer) observer.disconnect(); stopSmoothScroll(); },
    get lenis() { return lenis; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
