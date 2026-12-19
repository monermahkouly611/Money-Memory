# Stack integration

Find the stack first (package.json, framework config files, theme files). Integrate the way the
project already works: its CSS system, its font loading, its way of adding scripts. Don't introduce
a new build tool or CSS framework.

The three pieces to place everywhere:
1. **Tokens + effects**: `assets/light-motion.css` (or its values translated into the project's token system).
2. **Boot snippet**: `assets/light-motion.boot.js`, **inline in `<head>`**, before the first paint.
3. **Runtime**: `assets/light-motion.js` (or the equivalent component), loaded after the content.

Then mark sections with `data-lm-section` and elements with `data-lm="…"`.

## Contents
- Plain HTML / static site generators
- Tailwind (v3 and v4)
- Next.js (App Router and Pages Router)
- React SPA (Vite, CRA) · Vue / Nuxt · Svelte / SvelteKit · Astro
- WordPress (classic and block themes)
- Shopify (Liquid) · Webflow / Wix / Framer / no-code builders
- Native apps (React Native, Flutter): tokens only
- Smooth scroll (Lenis) and dependency vetting

## Plain HTML / Jekyll / Hugo / Eleventy
Copy `light-motion.css` and `light-motion.js` next to the site's assets. In the base layout:
```html
<head>
  …
  <script>/* paste light-motion.boot.js here */</script>
  <link rel="stylesheet" href="/assets/light-motion.css">
</head>
<body>
  …
  <script>window.LightMotionConfig = { trigger: 0.3, smoothDuration: 2 };</script>
  <script src="/assets/light-motion.js" defer></script>
</body>
```

## Tailwind
- Keep the CSS variables; expose them as Tailwind colours so markup stays idiomatic.
  - v4 (`@theme` in CSS): `@theme inline { --color-lm-accent: var(--lm-accent); … }` → `bg-lm-accent`.
  - v3 (`tailwind.config.js`): `theme.extend.colors.lm = { accent: 'var(--lm-accent)', … }`.
- Effects stay in plain CSS (the keyframes and `[data-lm]` selectors); Tailwind doesn't need to know them.
- Tailwind v4 writes `translate`/`scale`/`rotate` as separate properties; the `lm-lift` keyframe already animates those, and the other effects use `transform`, which composes with them.

## Next.js (App Router)
- CSS: import `light-motion.css` in the root (or route-group) layout.
- Boot: `<script dangerouslySetInnerHTML={{ __html: BOOT }} />` as the first child of the layout's body wrapper (or in `<head>`), with `BOOT` exported from a small `.ts` file.
- `suppressHydrationWarning` on `<html>` (the boot adds a class) and on every `data-lm-section` element (the runtime adds `data-lm-inview` before React hydrates them). Without it you get hydration warnings in dev.
- Runtime as a client component that runs on every route change:
```tsx
"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
export function LightMotion() {
  const pathname = usePathname();
  useEffect(() => {
    import("./light-motion.js").then(() => window.LightMotion?.refresh());
  }, [pathname]);
  return null;
}
```
  (or port the runtime into the component as TypeScript; keep the same behaviour).
- Fonts through `next/font` (e.g. `Rubik`/`Heebo` with `subsets: ["hebrew","latin"]`).
- Anchor links: let the router scroll; give targets `scroll-margin-top` equal to the header height.
- Pages Router: same, with the boot in `_document.tsx` `<Head>` and the effect in `_app.tsx` on `router.events`.

## React SPA (Vite/CRA) · Vue / Nuxt · Svelte / SvelteKit · Astro
- Boot inline in `index.html` / `app.html` / the Nuxt `app.head.script` with `innerHTML` / Astro layout `<script is:inline>`.
- Load the runtime once; call `window.LightMotion.refresh()` after each route change (React Router `useLocation` effect, Vue `router.afterEach`, SvelteKit `afterNavigate`, Astro `astro:page-load`).
- SSR frameworks may warn about the added attributes; suppress per framework (Vue: `data-allow-mismatch`, React: `suppressHydrationWarning`).

## WordPress
- Classic theme: add the CSS/JS files to the theme (child theme if the theme is third-party) and enqueue in `functions.php`:
```php
add_action('wp_head', function () {
  echo '<script>' . file_get_contents(get_stylesheet_directory() . '/assets/light-motion.boot.js') . '</script>';
}, 1);
add_action('wp_enqueue_scripts', function () {
  $dir = get_stylesheet_directory_uri() . '/assets/';
  wp_enqueue_style('light-motion', $dir . 'light-motion.css', [], '1.0');
  wp_enqueue_script('light-motion', $dir . 'light-motion.js', [], '1.0', ['strategy' => 'defer', 'in_footer' => true]);
});
```
- Add `data-lm-section` / `data-lm` in the template files (`front-page.php`, template parts). For page-builder content, add them through the builder's "custom attributes" field, or target sections by selector from `LightMotionConfig` and let a tiny script add the attributes.
- Block themes: put tokens in `theme.json` (`settings.color.palette`, `settings.typography`) mapped to the same roles, keep the effects CSS as a theme stylesheet.
- Never edit a parent theme or plugin files directly.

## Shopify (Liquid)
Upload the files to `assets/`, include with `{{ 'light-motion.css' | asset_url | stylesheet_tag }}` and a deferred `<script src="{{ 'light-motion.js' | asset_url }}">`, boot inline in `theme.liquid` `<head>`. Add attributes in section files; expose "animate this section" as a section setting checkbox if the merchant edits in the theme editor.

## Webflow / Wix / Framer / Squarespace
Use the site-wide custom code areas: boot in the head code, CSS in a `<style>` block, runtime before `</body>`. Add `data-lm-section` / `data-lm` as custom attributes in the designer. Colours and fonts go through the builder's own style panel (map to the same roles). Smooth scroll only if the platform allows external scripts.

## Native apps (React Native, Flutter, SwiftUI)
The skill's web runtime does not apply. Port only what fits: palette roles, type scale, radii and shadows into the app's theme; entrance motion with the platform's animation API using the same durations/easing (RN Reanimated `withTiming(…, { duration: 800, easing: Easing.bezier(0.16,1,0.3,1) })`), and respect the OS "reduce motion" setting. Say clearly in the report that this is a port, not the web template.

## Smooth scroll (Lenis) and dependency vetting
- Optional. The runtime uses Lenis only if it is present (`window.Lenis`, or `LightMotionConfig.Lenis` when imported as a module).
- Before adding it, vet it the way the environment requires (if a `pre-install-scan` skill or a project rule about new packages exists, follow it). Pin an exact version; prefer a release that has been out for at least a few days.
- npm projects: `npm i lenis@<version>` (or pnpm/yarn), then `import Lenis from "lenis"` and pass it as `LightMotionConfig.Lenis`.
- No-build sites: self-host the vetted file from the npm package (`dist/lenis.min.js`) next to the runtime. Don't hot-link a CDN the user didn't approve.
- If the user declines a dependency: native scrolling, entrances still work.
