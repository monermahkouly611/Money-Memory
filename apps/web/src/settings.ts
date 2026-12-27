/** The settings of one build, read from the environment. Every problem is reported at once, never with a value. */
import type { LegalDetails } from "@money-memory/shared/legal";
import { z } from "zod";
import { PRICING, undecidedRows, type Pricing } from "./pricing.js";

export interface Settings {
  env: "preview" | "production";
  siteUrl: string;
  /** Empty only in a preview build. */
  contactEmail: string;
  legal: LegalDetails;
  termsVersion: string;
  privacyVersion: string;
  appStoreUrl: string;
  playUrl: string;
  sales: boolean;
  checkoutUrl: string;
  cancelUrl: string;
  phone: string;
}

export const PREVIEW_URL = "http://127.0.0.1:4173";

const NEEDED_IN_PRODUCTION = [
  "SITE_URL",
  "SITE_CONTACT_EMAIL",
  "LEGAL_NAME",
  "LEGAL_ID",
  "LEGAL_ADDRESS",
  "PRIVACY_EMAIL",
  "LEGAL_EMAIL_PROVIDER",
  "LEGAL_EFFECTIVE_DATE",
  "TERMS_VERSION",
  "PRIVACY_VERSION",
] as const;
const NEEDED_FOR_SALES = ["SITE_CHECKOUT_URL", "SITE_CANCEL_URL", "SITE_PHONE"] as const;

const httpsUrl = z.url({ protocol: /^https$/ });

export class SettingsError extends Error {
  constructor(readonly problems: string[]) {
    super(`The website cannot be built:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
    this.name = "SettingsError";
  }
}

export function loadSettings(source: Record<string, string | undefined>, pricing: Pricing = PRICING): Settings {
  const problems: string[] = [];
  const get = (name: string): string => (source[name] ?? "").trim();
  const check = (name: string, ok: (value: string) => boolean, rule: string): void => {
    const value = get(name);
    if (value !== "" && !ok(value)) problems.push(`${name} ${rule}`);
  };

  check("SITE_ENV", (v) => v === "preview" || v === "production", "must be preview or production");
  check("SITE_SALES", (v) => v === "on" || v === "off", "must be on or off");
  const production = get("SITE_ENV") === "production";
  const sales = get("SITE_SALES") === "on";

  const needed: string[] = [...(production ? NEEDED_IN_PRODUCTION : []), ...(sales ? NEEDED_FOR_SALES : [])];
  for (const name of needed) if (get(name) === "") problems.push(`${name} is missing`);

  check(
    "SITE_URL",
    (v) => {
      if (!production && v === PREVIEW_URL) return true;
      return httpsUrl.safeParse(v).success && new URL(v).origin === v.replace(/\/$/, "");
    },
    "must be an https address without a path",
  );
  for (const name of ["SITE_CONTACT_EMAIL", "PRIVACY_EMAIL"]) {
    check(name, (v) => z.email().safeParse(v).success, "must be an email address");
  }
  for (const name of ["TERMS_VERSION", "PRIVACY_VERSION"]) {
    check(name, (v) => !production || v !== "dev", "must not be dev in production");
  }
  const store = (name: string, prefix: string): void =>
    check(name, (v) => v.startsWith(prefix) && httpsUrl.safeParse(v).success, `must start with ${prefix}`);
  store("SITE_APP_STORE_URL", "https://apps.apple.com/");
  store("SITE_PLAY_URL", "https://play.google.com/store/apps/details?id=");
  for (const name of ["SITE_CHECKOUT_URL", "SITE_CANCEL_URL"]) {
    check(name, (v) => httpsUrl.safeParse(v).success, "must be an https address");
  }
  check("SITE_PHONE", (v) => /^\+?[0-9][0-9 -]{6,18}$/.test(v), "must be a phone number");

  if (sales) {
    const open = undecidedRows(pricing);
    if (open.length > 0) problems.push(`SITE_SALES cannot be on: undecided rows in src/pricing.ts (${open.join(", ")})`);
  }
  if (problems.length > 0) throw new SettingsError(problems);

  return {
    env: production ? "production" : "preview",
    siteUrl: (get("SITE_URL") || PREVIEW_URL).replace(/\/$/, ""),
    contactEmail: get("SITE_CONTACT_EMAIL"),
    legal: {
      name: get("LEGAL_NAME"),
      id: get("LEGAL_ID"),
      address: get("LEGAL_ADDRESS"),
      email: get("PRIVACY_EMAIL"),
      emailProvider: get("LEGAL_EMAIL_PROVIDER"),
      effectiveDate: get("LEGAL_EFFECTIVE_DATE"),
    },
    termsVersion: get("TERMS_VERSION"),
    privacyVersion: get("PRIVACY_VERSION"),
    appStoreUrl: get("SITE_APP_STORE_URL"),
    playUrl: get("SITE_PLAY_URL"),
    sales,
    checkoutUrl: get("SITE_CHECKOUT_URL"),
    cancelUrl: get("SITE_CANCEL_URL"),
    phone: get("SITE_PHONE"),
  };
}
