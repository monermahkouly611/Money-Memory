/** Every page of the site: its address, its title and what is in it. Each one exists in the three languages. */
import type { DocKey } from "@money-memory/shared/legal";
import type { Html } from "../html.js";
import { LANGS, plain, type Lang, type TextKey } from "../i18n.js";
import type { Context } from "../parts.js";
import { about } from "./about.js";
import { contact } from "./contact.js";
import { faq } from "./faq.js";
import { features } from "./features.js";
import { home } from "./home.js";
import { how } from "./how.js";
import { legal, legalTitle } from "./legal.js";
import { pricingPage } from "./pricing.js";

export interface Page {
  slug: string;
  title: (context: Context) => string;
  description: (context: Context) => string;
  body: (context: Context) => Html;
  /** Languages with their own text of this page. */
  languages: readonly Lang[];
}

const named = (title: string): string => `${title} | Money Memory`;

type MetaName = "home" | "features" | "how" | "pricing" | "about" | "faq" | "contact";

const plainPage = (slug: string, meta: MetaName, body: (context: Context) => Html): Page => ({
  slug,
  title: ({ lang }) => {
    const title = plain(lang, `meta.${meta}.title`);
    return meta === "home" ? title : named(title);
  },
  description: ({ lang }) => plain(lang, `meta.${meta}.desc`),
  body,
  languages: LANGS,
});

const legalPage = (doc: DocKey, description: TextKey): Page => ({
  slug: doc,
  title: ({ lang }) => named(legalTitle(lang, doc)),
  description: ({ lang }) => plain(lang, description),
  body: legal(doc),
  languages: ["he", "en"],
});

export const PAGES: readonly Page[] = [
  plainPage("", "home", home),
  plainPage("features", "features", features),
  plainPage("how-it-works", "how", how),
  plainPage("pricing", "pricing", pricingPage),
  plainPage("about", "about", about),
  plainPage("faq", "faq", faq),
  plainPage("contact", "contact", contact),
  legalPage("privacy", "meta.privacy.desc"),
  legalPage("terms", "meta.terms.desc"),
  legalPage("accessibility", "meta.accessibility.desc"),
  legalPage("delete-account", "meta.delete.desc"),
];
