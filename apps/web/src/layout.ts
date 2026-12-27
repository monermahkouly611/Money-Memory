/** The frame around every page: head, header, footer. */
import { html, raw, type Html } from "./html.js";
import { DEFAULT_LANG, dirOf, LANG_NAMES, LANGS, OG_LOCALES, plain, t, type Lang, type TextKey } from "./i18n.js";
import { detail, ltr, mail, orNotSet, pageUrl, type Context } from "./parts.js";
import { CSP } from "./security.js";
import { DARK, LIGHT } from "./tokens.js";

export interface PageHead {
  slug: string;
  title: string;
  description: string;
  /** Languages that have their own text of this page; a language that is not listed points to the Hebrew address. */
  languages: readonly Lang[];
}

const NAV: ReadonlyArray<[string, TextKey]> = [
  ["features", "nav.features"],
  ["how-it-works", "nav.how"],
  ["pricing", "nav.pricing"],
  ["about", "nav.about"],
  ["faq", "nav.faq"],
  ["contact", "nav.contact"],
];

const FOOTER: ReadonlyArray<[TextKey, ReadonlyArray<[string, TextKey]>]> = [
  ["footer.product", [["", "nav.home"], ["features", "nav.features"], ["how-it-works", "nav.how"], ["pricing", "nav.pricing"]]],
  ["footer.help", [["faq", "nav.faq"], ["contact", "nav.contact"], ["about", "nav.about"], ["delete-account", "nav.delete"]]],
  ["footer.legal", [["privacy", "nav.privacy"], ["terms", "nav.terms"], ["accessibility", "nav.accessibility"]]],
];

/** The app's icon as a small drawing: a calendar page with a tick. */
export const mark = raw(
  '<svg class="mark" viewBox="262 190 500 588" width="24" height="28" aria-hidden="true" focusable="false"><rect x="262" y="246" width="500" height="532" rx="104" fill="#F6F4EE"/><path d="M262 396V350c0-57 47-104 104-104h292c57 0 104 47 104 104v46z" fill="#F2B9A0"/><rect x="366" y="190" width="52" height="128" rx="26" fill="#F6F4EE"/><rect x="606" y="190" width="52" height="128" rx="26" fill="#F6F4EE"/><path d="M388 588l88 88 166-180" fill="none" stroke="#2F5A41" stroke-width="66" stroke-linecap="round" stroke-linejoin="round"/></svg>',
);

function links(lang: Lang, slug: string, items: ReadonlyArray<[string, TextKey]>): Html[] {
  return items.map(
    ([to, key]) => html`<li><a href="${pageUrl(lang, to)}"${raw(to === slug ? ' aria-current="page"' : "")}>${t(lang, key)}</a></li>`,
  );
}

function languages(lang: Lang, slug: string): Html {
  const items = LANGS.map(
    (other) => html`<li><a href="${pageUrl(other, slug)}" lang="${other}" hreflang="${other}"${raw(other === lang ? ' aria-current="true"' : "")}>${LANG_NAMES[other]}</a></li>`,
  );
  return html`<ul class="langs" aria-label="${plain(lang, "common.language")}">${items}</ul>`;
}

function header(lang: Lang, slug: string): Html {
  return html`<a class="skip" href="#main">${t(lang, "common.skip")}</a>
<header class="bar deep">
<div class="wrap bar-row">
<a class="brand" href="${pageUrl(lang, "")}">${mark}<span dir="ltr">Money Memory</span></a>
<nav class="wide" aria-label="${plain(lang, "common.mainNav")}"><ul>${links(lang, slug, NAV)}</ul></nav>
<div class="wide">${languages(lang, slug)}</div>
<details class="menu"><summary>${t(lang, "common.menu")}</summary><div class="menu-panel deep"><nav aria-label="${plain(lang, "common.mainNav")}"><ul>${links(lang, slug, NAV)}</ul></nav>${languages(lang, slug)}</div></details>
</div>
</header>`;
}

function footer({ lang, settings }: Context, slug: string): Html {
  const groups = FOOTER.map(
    ([heading, items]) => html`<div><h2>${t(lang, heading)}</h2><ul>${links(lang, slug, items)}</ul></div>`,
  );
  return html`<footer class="foot deep">
<div class="wrap">
<nav class="foot-groups" aria-label="${plain(lang, "common.footerNav")}">${groups}</nav>
${settings.sales && html`<p><a class="cancel" href="${settings.cancelUrl}" rel="noopener">${t(lang, "footer.cancel")}</a></p>`}
<p>${t(lang, "footer.noBank")}</p>
<p>${t(lang, "footer.operator", { legalName: detail(settings.legal.name), legalId: ltr(orNotSet(settings.legal.id)) })}</p>
${settings.contactEmail !== "" && html`<p>${mail(settings.contactEmail)}</p>`}
${languages(lang, slug)}
</div>
</footer>`;
}

/** The parts of the head that every page has, the two special pages too. */
export function headStart(title: string, context: Pick<Context, "asset" | "settings">, noindex: boolean): Html {
  const { asset, settings } = context;
  const icon = (name: string, markup: (url: string) => Html): Html | false => {
    const url = asset(name);
    return url !== null && markup(url);
  };
  return html`<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${raw(CSP)}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="${LIGHT.deep}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${DARK.deep}" media="(prefers-color-scheme: dark)">
${(noindex || settings.env !== "production") && raw('<meta name="robots" content="noindex">')}
<title>${title}</title>
${icon("icons/icon.svg", (url) => html`<link rel="icon" type="image/svg+xml" href="${url}">`)}
${icon("icons/icon-32.png", (url) => html`<link rel="icon" type="image/png" sizes="32x32" href="${url}">`)}
${icon("icons/icon-180.png", (url) => html`<link rel="apple-touch-icon" href="${url}">`)}
${icon("icons/icon-512.png", (url) => html`<link rel="icon" type="image/png" sizes="512x512" href="${url}">`)}
${icon("assets/site.css", (url) => html`<link rel="stylesheet" href="${url}">`)}`;
}

export function renderPage(context: Context, head: PageHead, body: Html): Html {
  const { lang, settings, asset } = context;
  const own = head.languages.includes(lang);
  const canonical = `${settings.siteUrl}${pageUrl(own ? lang : DEFAULT_LANG, head.slug)}`;
  const alternates = own
    ? [...head.languages.map((other) => [other, other] as const), ["x-default", DEFAULT_LANG] as const].map(
        ([code, other]) => html`<link rel="alternate" hreflang="${code}" href="${settings.siteUrl}${pageUrl(other, head.slug)}">\n`,
      )
    : [];
  const picture = asset(`img/og-${lang}.png`);
  return html`<!doctype html>
<html lang="${lang}" dir="${dirOf(lang)}">
<head>
${headStart(head.title, context, false)}
<meta name="description" content="${head.description}">
<link rel="canonical" href="${canonical}">
${alternates}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Money Memory">
<meta property="og:title" content="${head.title}">
<meta property="og:description" content="${head.description}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="${OG_LOCALES[lang]}">
${picture !== null && html`<meta property="og:image" content="${settings.siteUrl}${picture}">`}
</head>
<body>
${header(lang, head.slug)}
<main id="main">
${body}
</main>
${footer(context, head.slug)}
</body>
</html>
`;
}
