import { DOCS, UI_TEXT, NOT_SET, escapeHtml, renderLegalBlocks, type DocKey, type Lang } from "@money-memory/shared/legal";
import type { LegalConfig } from "../config.js";

export { escapeHtml };

export function parseLang(value: unknown): Lang {
  return value === "en" ? "en" : "he";
}

export interface PageInfo {
  legal: LegalConfig;
  termsVersion: string;
  privacyVersion: string;
}

/** A complete, self-contained HTML page. No scripts, no external files, no cookies. */
export function renderLegalPage(doc: DocKey, lang: Lang, info: PageInfo): string {
  const ui = UI_TEXT[lang];
  const content = DOCS[doc][lang];
  const rtl = lang === "he";
  const version = doc === "terms" ? info.termsVersion : doc === "privacy" ? info.privacyVersion : "";
  const effective = info.legal.effectiveDate.length > 0 ? info.legal.effectiveDate : NOT_SET;
  const nav = (["privacy", "terms", "accessibility", "delete-account"] as const)
    .map((key) =>
      key === doc
        ? `<strong>${escapeHtml(ui.docs[key])}</strong>`
        : `<a href="/${key}?lang=${lang}">${escapeHtml(ui.docs[key])}</a>`,
    )
    .join(" · ");
  const blocks = renderLegalBlocks(doc, lang, info.legal);
  // The delete-account page is instructions, not a document that people accept, so it has no version or date.
  const meta =
    doc === "delete-account"
      ? ""
      : [
          version ? `${escapeHtml(ui.version)}: ${escapeHtml(version)}` : "",
          `${escapeHtml(ui.effective)}: ${escapeHtml(effective)}`,
        ]
          .filter(Boolean)
          .join(" · ");
  return `<!doctype html>
<html lang="${lang}" dir="${rtl ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(content.title)} – Money Memory</title>
<style>
body{margin:0;background:#fbf8ff;color:#1c1929;font:17px/1.65 system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
main{max-width:46rem;margin:0 auto;padding:1.5rem 1rem 3rem}
a{color:#4f28cd}
a:focus,button:focus{outline:3px solid #4f28cd;outline-offset:2px}
h1{font-size:1.9rem;margin:.5rem 0}
h2{font-size:1.2rem;margin:2rem 0 .5rem}
nav,.meta{color:#4a4458;font-size:.95rem}
nav{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:space-between}
li{margin:.4rem 0}
</style>
</head>
<body>
<main>
<nav aria-label="Money Memory"><span>${nav}</span><a href="/${doc}?lang=${ui.other}" lang="${ui.other}" hreflang="${ui.other}">${escapeHtml(ui.language)}</a></nav>
<h1>${escapeHtml(content.title)}</h1>
${meta ? `<p class="meta">${meta}</p>` : ""}
${blocks}
</main>
</body>
</html>`;
}

export const LEGAL_CSP = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
