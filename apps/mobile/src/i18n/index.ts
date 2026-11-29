import type { Locale } from "@money-memory/shared";
import ar from "./ar.json";
import en from "./en.json";
import he from "./he.json";

export const LOCALES: readonly Locale[] = ["he", "ar", "en"];
export const DEFAULT_LOCALE: Locale = "he";

const dictionaries: Record<Locale, Record<string, string>> = { he, ar, en };

export function isRtlLocale(locale: Locale): boolean {
  return locale === "he" || locale === "ar";
}

/** Looks up a key and fills `{name}` placeholders. A missing key shows the key itself. */
export function translate(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
): string {
  const template = dictionaries[locale][key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}
