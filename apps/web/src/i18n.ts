/** The website's own texts. One key, three languages. */
import { escapeHtml } from "@money-memory/shared/legal";
import { raw, type Html } from "./html.js";
import ar from "./i18n/ar.json" with { type: "json" };
import en from "./i18n/en.json" with { type: "json" };
import he from "./i18n/he.json" with { type: "json" };

export type Lang = "he" | "ar" | "en";
export const LANGS: readonly Lang[] = ["he", "ar", "en"];
export const DEFAULT_LANG: Lang = "he";
/** Each language written in its own script. */
export const LANG_NAMES: Record<Lang, string> = { he: "עברית", ar: "العربية", en: "English" };
export const OG_LOCALES: Record<Lang, string> = { he: "he_IL", ar: "ar_IL", en: "en_US" };

export const TEXTS: Record<Lang, Record<string, string>> = { he, ar, en };

export type TextKey = keyof typeof en;

export const dirOf = (lang: Lang): "rtl" | "ltr" => (lang === "en" ? "ltr" : "rtl");

/** Keys that were printed, so a test can find texts that nothing uses. */
export const usedKeys = new Set<string>();

function lookup(lang: Lang, key: TextKey): string {
  usedKeys.add(key);
  const text = TEXTS[lang][key];
  if (text === undefined || text === "") throw new Error(`No ${lang} text for ${key}`);
  return text;
}

function fill(text: string, key: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`No value for {${name}} in ${key}`);
    return value;
  });
}

/** Keeps the product's name on one line, and a Hebrew prefix with the Latin word or number after its hyphen. */
export const typeset = (text: string): string =>
  text.replace(/Money Memory/g, "Money\u00a0Memory").replace(/([\u05d0-\u05ea])-(?=[A-Za-z0-9{])/g, "$1-\u2060");

/** Text for an HTML body: the text is escaped first, then each {token} gets its ready markup. */
export function t(lang: Lang, key: TextKey, tokens: Record<string, Html> = {}): Html {
  const values = Object.fromEntries(Object.entries(tokens).map(([name, markup]) => [name, markup.value]));
  return raw(fill(typeset(escapeHtml(lookup(lang, key))), key, values));
}

/** Text as a plain string, for attributes and titles. Whoever prints it escapes it. */
export function plain(lang: Lang, key: TextKey, tokens: Record<string, string> = {}): string {
  return fill(lookup(lang, key), key, tokens);
}
