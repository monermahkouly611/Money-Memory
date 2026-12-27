import { describe, expect, it } from "vitest";
import { PRICING } from "../src/pricing.js";
import { loadSettings, SettingsError } from "../src/settings.js";
import { decided, productionEnv, salesEnv } from "./fixtures.js";

function problems(env: Record<string, string>, pricing = PRICING): string[] {
  try {
    loadSettings(env, pricing);
  } catch (error) {
    if (error instanceof SettingsError) return error.problems;
    throw error;
  }
  return [];
}

describe("settings", () => {
  it("builds a preview with nothing set", () => {
    const settings = loadSettings({});
    expect(settings.env).toBe("preview");
    expect(settings.sales).toBe(false);
    expect(settings.siteUrl).toBe("http://127.0.0.1:4173");
  });

  it("stops production and names everything that is missing, counting empty values as missing", () => {
    const found = problems({ SITE_ENV: "production", LEGAL_NAME: "  " });
    for (const name of ["SITE_URL", "SITE_CONTACT_EMAIL", "LEGAL_NAME", "LEGAL_ID", "LEGAL_ADDRESS", "PRIVACY_EMAIL", "LEGAL_EMAIL_PROVIDER", "LEGAL_EFFECTIVE_DATE", "TERMS_VERSION", "PRIVACY_VERSION"]) {
      expect(found).toContain(`${name} is missing`);
    }
    expect(problems(productionEnv)).toEqual([]);
  });

  it("never puts a value in a message, and refuses javascript and http links", () => {
    const bad = {
      ...productionEnv,
      SITE_URL: "http://secret-host.example",
      SITE_CONTACT_EMAIL: "secret-value",
      TERMS_VERSION: "dev",
      SITE_APP_STORE_URL: "javascript:alert(1)",
      SITE_PLAY_URL: "http://play.google.com/store/apps/details?id=x",
      SITE_CHECKOUT_URL: "javascript:alert(2)",
      SITE_CANCEL_URL: "http://cancel.example",
    };
    const found = problems(bad);
    expect(found).toHaveLength(7);
    expect(found.join("\n")).not.toMatch(/secret|alert|cancel\.example/);
  });

  it("needs three settings and no undecided row before sales open", () => {
    const found = problems({ SITE_SALES: "on" });
    for (const name of ["SITE_CHECKOUT_URL", "SITE_CANCEL_URL", "SITE_PHONE"]) expect(found).toContain(`${name} is missing`);
    expect(problems(salesEnv).join()).toContain("undecided rows");
    expect(problems(salesEnv, decided)).toEqual([]);
  });
});
