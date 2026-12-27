import { DOCS, escapeHtml } from "@money-memory/shared/legal";
import { afterAll, describe, expect, it } from "vitest";
import { LANGS, TEXTS, typeset, usedKeys, type Lang } from "../src/i18n.js";
import { PRICING } from "../src/pricing.js";
import { CSP } from "../src/security.js";
import { build, LEGAL, PAGE_PATHS, pathOf, SLUGS, visible } from "./build.js";
import { decided, productionEnv, salesEnv, storeEnv } from "./fixtures.js";

const off = build(productionEnv);
const on = build({ ...salesEnv, ...storeEnv }, decided);
const sites = [["sales off", off], ["sales on", on]] as const;
afterAll(() => {
  off.remove();
  on.remove();
});

const all = (html: string, pattern: RegExp): string[] => [...html.matchAll(pattern)].map((match) => match[1] ?? "");
const pagesOf = (files: string[]): string[] => files.filter((file) => file.endsWith(".html"));
/** The text of one key as it stands in a page, up to its first {token}. */
const written = (lang: Lang, key: string): string => typeset(escapeHtml(TEXTS[lang][key] ?? "")).split("{")[0] ?? "";

describe("the built site", () => {
  it("has 33 pages, the redirect and the 404 page", () => {
    for (const path of [...PAGE_PATHS, "index.html", "404.html", "robots.txt", "sitemap.xml"]) expect(off.files).toContain(path);
    expect(pagesOf(off.files)).toHaveLength(35);
    expect(off.read("index.html")).toContain('<meta http-equiv="refresh" content="0; url=/he/">');
  });

  it("prints every text somewhere, and leaves no {token} behind", () => {
    expect(Object.keys(TEXTS.en).filter((key) => !usedKeys.has(key))).toEqual([]);
    for (const [, site] of sites) for (const path of pagesOf(site.files)) expect(site.read(path), path).not.toMatch(/\{[a-zA-Z]+\}/);
  });

  it("points every link of its own at a file and an id that exist", () => {
    for (const [, site] of sites) {
      for (const path of pagesOf(site.files)) {
        const page = site.read(path);
        const targets = [...all(page, /\s(?:href|src|srcset)="([^"]*)"/g), ...all(page, /property="og:(?:url|image)" content="([^"]*)"/g)];
        for (const target of targets) {
          const own = target.replace("https://site.example", "");
          if (own.startsWith("#")) expect(page, `${path} ${target}`).toContain(`id="${own.slice(1)}"`);
          else if (own.startsWith("/")) expect(site.files, `${path} ${target}`).toContain(own.endsWith("/") ? `${own.slice(1)}index.html` : own.slice(1));
        }
      }
    }
  });

  it("loads nothing from outside and runs nothing", () => {
    const allowed = [storeEnv.SITE_APP_STORE_URL, storeEnv.SITE_PLAY_URL, salesEnv.SITE_CHECKOUT_URL, salesEnv.SITE_CANCEL_URL];
    for (const [, site] of sites) {
      for (const path of pagesOf(site.files)) {
        const page = site.read(path);
        expect(page, path).not.toMatch(/<script|<style|<form|<iframe|<[^>]*\s(?:style|on[a-z]+)=/i);
        expect(page, path).toContain(`<meta http-equiv="Content-Security-Policy" content="${CSP}">`);
        for (const source of all(page, /<(?:img|source)[^>]*?\s(?:src|srcset)="([^"]*)"/g)) expect(source.startsWith("/"), source).toBe(true);
        for (const source of all(page, /<link rel="(?:stylesheet|icon|apple-touch-icon)"[^>]*href="([^"]*)"/g)) expect(source.startsWith("/"), source).toBe(true);
        for (const link of all(page, /<a\s[^>]*href="([^"]*)"/g)) {
          if (link.startsWith("/") || link.startsWith("#") || link.startsWith("mailto:") || link.startsWith("tel:")) continue;
          expect(allowed, `${path} ${link}`).toContain(link);
        }
      }
      expect(site.read(site.files.find((file) => file.endsWith(".css")) ?? "")).not.toMatch(/url\(|@import|@font-face/);
    }
    expect(CSP).toBe("default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'");
  });

  it("frames every page: language, one h1, heading order, title, description, skip link, alt", () => {
    for (const [, site] of sites) {
      for (const lang of LANGS) {
        const titles = new Set<string>();
        const descriptions = new Set<string>();
        for (const slug of SLUGS) {
          const path = pathOf(lang, slug);
          const page = site.read(path);
          expect(page).toContain(`<html lang="${lang}" dir="${lang === "en" ? "ltr" : "rtl"}">`);
          const levels = all(page, /<h([1-6])[\s>]/g).map(Number);
          expect(levels.filter((level) => level === 1), path).toHaveLength(1);
          expect(levels[0], path).toBe(1);
          levels.reduce((before, level) => {
            expect(level, `${path} h${before} then h${level}`).toBeLessThanOrEqual(before + 1);
            return level;
          });
          const title = all(page, /<title>([^<]*)<\/title>/g)[0] ?? "";
          const description = all(page, /<meta name="description" content="([^"]*)">/g)[0] ?? "";
          expect(title.length).toBeGreaterThan(0);
          expect(description.length).toBeGreaterThan(0);
          titles.add(title);
          descriptions.add(description);
          expect(page.slice(page.indexOf("<body>")).match(/<a\s[^>]*>/)?.[0], path).toContain('class="skip"');
          for (const image of page.match(/<img[^>]*>/g) ?? []) expect(image).toMatch(/\salt="[^"]+"/);
        }
        expect(titles.size).toBe(SLUGS.length);
        expect(descriptions.size).toBe(SLUGS.length);
      }
    }
  });

  it("asks search engines to stay away from a preview only", () => {
    const preview = build();
    expect(preview.read("he/index.html")).toContain('content="noindex"');
    expect(preview.read("robots.txt")).toContain("Disallow: /");
    preview.remove();
    expect(off.read("he/index.html")).not.toContain("noindex");
    expect(off.read("robots.txt")).toContain("Allow: /");
    expect(off.read("404.html")).toContain("noindex");
  });

  it("lists 29 addresses; an Arabic legal page points to the Hebrew one", () => {
    const sitemap = off.read("sitemap.xml");
    expect(all(sitemap, /<loc>([^<]*)<\/loc>/g)).toHaveLength(29);
    for (const slug of LEGAL) {
      expect(sitemap).not.toContain(`<loc>https://site.example/ar/${slug}/</loc>`);
      const arabic = off.read(pathOf("ar", slug));
      expect(arabic).toContain(`<link rel="canonical" href="https://site.example/he/${slug}/">`);
      expect(arabic).not.toContain('rel="alternate"');
      for (const lang of ["he", "en"] as const) {
        expect(all(off.read(pathOf(lang, slug)), /<link rel="alternate" hreflang="([^"]*)"/g)).toEqual(["he", "en", "x-default"]);
      }
    }
    for (const entry of all(sitemap, /<url>(.*?)<\/url>/g)) {
      const own = entry.match(/<loc>([^<]*)<\/loc>/)?.[1] ?? "";
      expect(all(entry, /href="([^"]*)"/g)).toContain(own);
    }
    expect(all(off.read("en/pricing/index.html"), /<link rel="alternate" hreflang="([^"]*)"/g)).toEqual(["he", "ar", "en", "x-default"]);
  });

  it("takes every price from the config", () => {
    for (const lang of LANGS) {
      const page = off.read(pathOf(lang, "pricing"));
      for (const amount of ["₪0", "₪24.90", "₪199", "₪16.58", "₪99.80"]) expect(page).toContain(`<bdi dir="ltr">${amount}</bdi>`);
      expect(off.read(pathOf(lang, ""))).toContain('<bdi dir="ltr">₪478.80</bdi>');
    }
    const other = build(productionEnv, { ...PRICING, monthlyAgorot: 3100, yearlyAgorot: 30000 });
    const page = other.read("en/pricing/index.html");
    for (const amount of ["₪31", "₪300", "₪25", "₪72"]) expect(page).toContain(`<bdi dir="ltr">${amount}</bdi>`);
    expect(page).not.toContain("₪24.90");
    other.remove();
  });

  it("says coming soon and offers nothing for sale while the settings are empty", () => {
    for (const lang of LANGS) {
      for (const slug of ["", "how-it-works"]) expect(off.read(pathOf(lang, slug))).toContain(written(lang, "common.soon"));
      for (const slug of SLUGS) {
        const page = off.read(pathOf(lang, slug));
        expect(page).not.toMatch(/apps\.apple\.com|play\.google\.com|pay\.example/);
        expect(page).not.toContain(written(lang, "footer.cancel"));
      }
    }
  });

  it("shows the store buttons, the checkout and the cancel link when they are set", () => {
    for (const lang of LANGS) {
      const home = on.read(pathOf(lang, ""));
      expect(home).not.toContain(written(lang, "common.soon"));
      expect(home).toContain(`href="${storeEnv.SITE_APP_STORE_URL}"`);
      expect(home).toContain(`href="${escapeHtml(storeEnv.SITE_PLAY_URL)}"`);
      expect(home).toContain(`href="${salesEnv.SITE_CANCEL_URL}"`);
      expect(on.read(pathOf(lang, "pricing"))).toContain(`href="${salesEnv.SITE_CHECKOUT_URL}"`);
    }
  });

  it("calls nothing part of Pro without saying it is planned while sales are off", () => {
    for (const lang of LANGS) {
      const tag = `<span class="tag">${written(lang, "common.planned")}</span>`;
      const home = off.read(pathOf(lang, ""));
      const pricing = off.read(pathOf(lang, "pricing"));
      expect(home).toContain(written(lang, "home.price.h.off"));
      expect(home).not.toContain(`${written(lang, "home.price.h.on")}<bdi`);
      expect(home).not.toContain(`<p class="lead text">${written(lang, "home.price.on")}<bdi`);
      expect(pricing).toContain(written(lang, "pricing.table.today"));
      expect(pricing).not.toContain(`>${written(lang, "pricing.table.h.on")}<`);
      const heads = all(pricing, /<div class="plan-head">([\s\S]*?)<\/div>/g);
      expect(heads).toHaveLength(3);
      expect(heads[0]).not.toContain(tag);
      expect(heads[1]).toContain(tag);
      expect(heads[2]).toContain(tag);
      const columns = all(pricing, /<th scope="col"[^>]*>(.*?)<\/th>/g);
      expect(columns[2]).toContain(tag);
      expect(columns[3]).toContain(tag);
      expect(all(on.read(pathOf(lang, "pricing")), /<div class="plan-head">([\s\S]*?)<\/div>/g)[1]).not.toContain(tag);
    }
  });

  it("offers no log in and no sign up", () => {
    for (const [, site] of sites) {
      for (const lang of LANGS) {
        for (const slug of SLUGS.filter((s) => !(LEGAL as readonly string[]).includes(s))) {
          expect(visible(site.read(pathOf(lang, slug)))).not.toMatch(/log ?in|sign ?up|התחברות|הרשמה|تسجيل الدخول|إنشاء حساب/i);
        }
      }
    }
  });

  it("escapes business details", () => {
    const hostile = build({ ...productionEnv, LEGAL_NAME: "<img src=x onerror=alert(1)>", LEGAL_ADDRESS: '"><script>x</script>' });
    for (const path of PAGE_PATHS) {
      const page = hostile.read(path);
      expect(page, path).not.toMatch(/<img src=x|<script>/);
    }
    expect(hostile.read("he/about/index.html")).toContain("&lt;img src=x");
    expect(hostile.read("en/privacy/index.html")).toContain("&lt;img src=x");
    hostile.remove();
  });

  it("prints every heading of the shared legal text", () => {
    for (const lang of LANGS) {
      for (const doc of LEGAL) {
        const page = off.read(pathOf(lang, doc));
        for (const block of DOCS[doc][lang === "en" ? "en" : "he"].blocks) expect(page).toContain(`<h2>${escapeHtml(block.heading)}</h2>`);
        if (lang === "ar") expect(page).toContain('<article lang="he" dir="rtl">');
      }
    }
  });
});
