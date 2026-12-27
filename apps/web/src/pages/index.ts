/** Every page of the site: its address, its title and what is in it. Each one exists in the three languages. */
import { html, type Html } from "../html.js";
import { LANGS, plain, t, type Lang, type TextKey } from "../i18n.js";
import type { Context } from "../parts.js";
import { home } from "./home.js";

export interface Page {
  slug: string;
  title: (context: Context) => string;
  description: (context: Context) => string;
  body: (context: Context) => Html;
  languages: readonly Lang[];
}

type MetaName = "home" | "features" | "how" | "pricing" | "about" | "faq" | "contact";

const plainPage = (slug: string, meta: MetaName, heading: TextKey, body?: (context: Context) => Html): Page => ({
  slug,
  title: ({ lang }) => {
    const title = plain(lang, `meta.${meta}.title`);
    return meta === "home" ? title : `${title} | Money Memory`;
  },
  description: ({ lang }) => plain(lang, `meta.${meta}.desc`),
  body: body ?? (({ lang }) => html`<div class="wrap"><h1>${t(lang, heading)}</h1></div>`),
  languages: LANGS,
});

export const PAGES: readonly Page[] = [
  plainPage("", "home", "home.h1", home),
  plainPage("features", "features", "features.h1"),
  plainPage("how-it-works", "how", "how.h1"),
  plainPage("pricing", "pricing", "pricing.h1"),
  plainPage("about", "about", "about.h1"),
  plainPage("faq", "faq", "faq.h1"),
  plainPage("contact", "contact", "contact.h1"),
];
