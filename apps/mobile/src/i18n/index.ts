import he from "./he.json";
import arJson from "./ar.json";
import enJson from "./en.json";
import type { Locale } from "@money-memory/shared";
import type { ClientError } from "../api/client";

export type I18nKey = keyof typeof he;

// A missing key in ar.json or en.json fails the typecheck.
// ar.json not yet reviewed by a native speaker (Q8).
const ar: Record<I18nKey, string> = arJson;
const en: Record<I18nKey, string> = enJson;
const heStrings: Record<I18nKey, string> = he;

const dictionaries: Record<Locale, Record<I18nKey, string>> = { he: heStrings, ar, en };

// Fixed to Hebrew until the language picker (task 8).
export const currentLocale: Locale = "he";

export function isRtl(locale: Locale): boolean {
  return locale === "he" || locale === "ar";
}

/** Looks up a string and replaces {name} placeholders with vars. */
export function t(key: I18nKey, vars?: Record<string, string | number>): string {
  const template = dictionaries[currentLocale][key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

/** Translation key for each error the api client can return. */
export const errorKeys: Record<ClientError, I18nKey> = {
  invalid_email: "error.invalid_email",
  invalid_code: "error.invalid_code",
  network: "error.network",
  invalid_request: "error.invalid_request",
  code_invalid: "error.code_invalid",
  code_expired: "error.code_expired",
  code_blocked: "error.code_blocked",
  signup_required: "error.signup_required",
  unauthorized: "error.unauthorized",
  internal_error: "error.internal_error",
};
