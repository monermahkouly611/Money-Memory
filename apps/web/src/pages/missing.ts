/** The two pages without a frame: the address without a language, and a page that does not exist. */
import { html, type Html } from "../html.js";
import { dirOf, LANG_NAMES, LANGS, t } from "../i18n.js";
import { headStart, mark } from "../layout.js";
import { pageUrl, type Context } from "../parts.js";

type Bare = Pick<Context, "asset" | "settings">;

function bare(context: Bare, title: string, extra: Html, body: Html): Html {
  return html`<!doctype html>
<html lang="he" dir="rtl">
<head>
${headStart(title, context, true)}
<meta name="description" content="Money Memory">
${extra}
</head>
<body class="deep lost">
<main id="main"><h1>${mark} <span dir="ltr">Money Memory</span></h1>${body}</main>
</body>
</html>
`;
}

export function redirect(context: Bare): Html {
  const extra = html`<meta http-equiv="refresh" content="0; url=/he/">
<link rel="canonical" href="${context.settings.siteUrl}/he/">`;
  return bare(context, "Money Memory", extra, html`<p><a href="/he/" lang="he">${LANG_NAMES.he}</a></p>`);
}

export function missing(context: Bare): Html {
  const lines = LANGS.map(
    (lang) => html`<div lang="${lang}" dir="${dirOf(lang)}"><p>${t(lang, "missing.title")}</p><p><a href="${pageUrl(lang, "")}">${t(lang, "missing.link")}</a></p></div>`,
  );
  return bare(context, "404 | Money Memory", html``, html`${lines}`);
}
