import request from "supertest";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";
import { setup } from "./helpers.js";

describe("legal pages", () => {
  for (const doc of ["privacy", "terms", "accessibility", "delete-account"]) {
    it(`/${doc} answers in Hebrew by default and in English with ?lang=en`, async () => {
      const { app } = setup();
      const he = await request(app).get(`/${doc}`);
      expect(he.status).toBe(200);
      expect(he.headers["content-type"]).toContain("text/html");
      expect(he.text).toContain('lang="he"');
      expect(he.text).toContain('dir="rtl"');
      const en = await request(app).get(`/${doc}?lang=en`);
      expect(en.text).toContain('lang="en"');
      expect(en.text).toContain('dir="ltr"');
    });
  }

  it("prints the business details and the versions, and sends a strict content policy", async () => {
    const { app } = setup();
    const res = await request(app).get("/terms?lang=en");
    expect(res.text).toContain("Test Ltd");
    expect(res.text).toContain("123456789");
    expect(res.text).toContain("privacy@example.com");
    expect(res.text).toContain("t1");
    expect(res.text).not.toContain("{legalName}");
    expect(res.headers["content-security-policy"]).toContain("default-src 'none'");
    expect(res.text).not.toContain("<script");
  });

  it("privacy page asks for separate financial consent, accessibility page shows its update date", async () => {
    const { app } = setup();
    const privacy = await request(app).get("/privacy?lang=en");
    expect(privacy.text).toContain("separate, explicit consent");
    const a11y = await request(app).get("/accessibility?lang=en");
    expect(a11y.text).toContain("Last updated:");
    expect(a11y.text).not.toContain("{effectiveDate}");
    expect(a11y.text).toContain("do not claim");
    const a11yHe = await request(app).get("/accessibility");
    expect(a11yHe.text).toContain("עודכן לאחרונה");
  });

  it("escapes business details and ignores unknown languages", async () => {
    const { app } = setup({
      legal: { name: "<img src=x onerror=alert(1)>", id: "1", address: "a", email: "e@x.com", emailProvider: "P", effectiveDate: "2026-12-15" },
    });
    const res = await request(app).get("/privacy?lang=fr");
    expect(res.text).toContain('lang="he"');
    expect(res.text).not.toContain("<img src=x");
    expect(res.text).toContain("&lt;img");
  });

  it("shows a visible marker, not a blank, when a detail is missing", async () => {
    const { app } = setup({ legal: { name: "", id: "", address: "", email: "", emailProvider: "", effectiveDate: "" } });
    const res = await request(app).get("/privacy?lang=en");
    expect(res.text).toContain("[not set]");
  });

  it("explains how to delete the account, without a version or date line or scripts", async () => {
    const { app } = setup();
    const en = await request(app).get("/delete-account?lang=en");
    expect(en.text).toContain("Delete your Money Memory account");
    expect(en.text).toContain("privacy@example.com");
    expect(en.text).toContain("Test Mail");
    expect(en.text).toContain("Test Ltd");
    expect(en.text).not.toContain('class="meta"');
    expect(en.text).not.toContain("<script");
    expect(en.headers["content-security-policy"]).toContain("default-src 'none'");
    const he = await request(app).get("/delete-account");
    expect(he.text).toContain("מחיקת החשבון ב-Money Memory");
    expect(he.text).toContain("«מחיקת החשבון שלי»");
    for (const doc of ["privacy", "terms", "accessibility"]) {
      expect((await request(app).get(`/${doc}`)).text).toContain('href="/delete-account?lang=he"');
    }
  });

  it("escapes and marks missing details on the delete-account page", async () => {
    const { app } = setup({
      legal: { name: "<img src=x>", id: "", address: "", email: "", emailProvider: "", effectiveDate: "" },
    });
    const res = await request(app).get("/delete-account?lang=en");
    expect(res.text).toContain("&lt;img");
    expect(res.text).not.toContain("<img");
    expect(res.text).toContain("[not set]");
  });

  it("does not leak into other paths", async () => {
    const { app } = setup();
    expect((await request(app).get("/privacy/extra")).status).toBe(404);
    expect((await request(app).get("/v1/privacy")).status).toBe(401);
  });

  it("refuses to start in production without the legal details", () => {
    const base = { DATABASE_URL: "x", SESSION_SECRET: "x".repeat(20), APP_ENV: "production" };
    expect(() => loadConfig(base)).toThrow(/LEGAL_NAME/);
    expect(
      loadConfig({
        ...base,
        LEGAL_NAME: "A",
        LEGAL_ID: "1",
        LEGAL_ADDRESS: "B",
        PRIVACY_EMAIL: "p@x.com",
        LEGAL_EMAIL_PROVIDER: "M",
        LEGAL_EFFECTIVE_DATE: "2026-12-15",
      }).legal.name,
    ).toBe("A");
  });
});
