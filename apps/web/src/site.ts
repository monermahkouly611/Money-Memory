/** Writes the whole website into a folder and returns the files it wrote, relative to that folder. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { html } from "./html.js";
import { dirOf, LANG_NAMES, LANGS, t } from "./i18n.js";
import { headStart, mark, renderPage } from "./layout.js";
import { PAGES } from "./pages/index.js";
import { pageUrl, type Context } from "./parts.js";
import { PRICING, undecidedRows, type Pricing } from "./pricing.js";
import type { Settings } from "./settings.js";
import { colourCss } from "./tokens.js";

const PUBLIC = fileURLToPath(new URL("../public", import.meta.url));
const STYLES = fileURLToPath(new URL("./styles/site.css", import.meta.url));

const hashed = (name: string, content: string | Uint8Array): string => {
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 10);
  const ext = extname(name);
  return `${name.slice(0, -ext.length)}.${hash}${ext}`;
};

export function buildSite(settings: Settings, outDir: string, pricing: Pricing = PRICING): string[] {
  if (settings.sales && undecidedRows(pricing).length > 0) throw new Error("Sales cannot be on while a plan row is undecided");
  const files: string[] = [];
  const write = (path: string, content: string | Uint8Array): void => {
    const target = join(outDir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    files.push(path);
  };

  const assets = new Map<string, string>();
  const publish = (name: string, content: string | Uint8Array): void => {
    const path = hashed(name, content);
    write(path, content);
    assets.set(name, `/${path}`);
  };
  for (const folder of ["icons", "img"]) {
    const from = join(PUBLIC, folder);
    if (!existsSync(from)) continue;
    for (const name of readdirSync(from).sort()) publish(`${folder}/${name}`, readFileSync(join(from, name)));
  }
  publish("assets/site.css", colourCss() + readFileSync(STYLES, "utf8"));
  const asset = (name: string): string | null => assets.get(name) ?? null;

  for (const page of PAGES) {
    for (const lang of LANGS) {
      const context: Context = { lang, settings, pricing, asset };
      const head = { slug: page.slug, title: page.title(context), description: page.description(context), languages: page.languages };
      write(`${pageUrl(lang, page.slug).slice(1)}index.html`, renderPage(context, head, page.body(context)).value);
    }
  }

  const bare = { settings, asset };
  write(
    "index.html",
    html`<!doctype html>
<html lang="he" dir="rtl">
<head>
${headStart("Money Memory", bare, true)}
<meta http-equiv="refresh" content="0; url=/he/">
<link rel="canonical" href="${settings.siteUrl}/he/">
<meta name="description" content="Money Memory">
</head>
<body class="deep lost">
<main id="main"><h1>${mark} <span dir="ltr">Money Memory</span></h1><p><a href="/he/" lang="he">${LANG_NAMES.he}</a></p></main>
</body>
</html>
`.value,
  );
  const lines = LANGS.map(
    (lang) => html`<div lang="${lang}" dir="${dirOf(lang)}"><p>${t(lang, "missing.title")}</p><p><a href="${pageUrl(lang, "")}">${t(lang, "missing.link")}</a></p></div>`,
  );
  write(
    "404.html",
    html`<!doctype html>
<html lang="he" dir="rtl">
<head>
${headStart("404 | Money Memory", bare, true)}
<meta name="description" content="Money Memory">
</head>
<body class="deep lost">
<main id="main"><h1>${mark} <span dir="ltr">Money Memory</span></h1>${lines}</main>
</body>
</html>
`.value,
  );

  // Only the pages that have their own text of the language; the others point to the Hebrew address.
  const entries = PAGES.flatMap((page) =>
    page.languages.map((lang) => {
      const alternates = [...page.languages.map((other) => [other, other] as const), ["x-default", "he"] as const]
        .map(([code, other]) => `<xhtml:link rel="alternate" hreflang="${code}" href="${settings.siteUrl}${pageUrl(other, page.slug)}"/>`)
        .join("");
      return `<url><loc>${settings.siteUrl}${pageUrl(lang, page.slug)}</loc>${alternates}</url>`;
    }),
  );
  write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join("\n")}\n</urlset>\n`,
  );
  const robots = settings.env === "production" ? `User-agent: *\nAllow: /\nSitemap: ${settings.siteUrl}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
  write("robots.txt", robots);
  return files;
}
