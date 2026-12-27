/** Made-up settings for tests. */
import { PRICING, type Pricing } from "../src/pricing.js";

export const productionEnv: Record<string, string> = {
  SITE_ENV: "production",
  SITE_URL: "https://site.example",
  SITE_CONTACT_EMAIL: "hello@site.example",
  LEGAL_NAME: "Test Ltd",
  LEGAL_ID: "123456789",
  LEGAL_ADDRESS: "1 Test Street",
  PRIVACY_EMAIL: "privacy@site.example",
  LEGAL_EMAIL_PROVIDER: "Test Mail",
  LEGAL_EFFECTIVE_DATE: "2027-01-01",
  TERMS_VERSION: "t1",
  PRIVACY_VERSION: "p1",
};

export const storeEnv = {
  SITE_APP_STORE_URL: "https://apps.apple.com/app/id1",
  SITE_PLAY_URL: "https://play.google.com/store/apps/details?id=example.test",
};

export const salesEnv: Record<string, string> = {
  ...productionEnv,
  SITE_SALES: "on",
  SITE_CHECKOUT_URL: "https://pay.example/checkout",
  SITE_CANCEL_URL: "https://pay.example/cancel",
  SITE_PHONE: "+972 3-000 0000",
};

export const decided: Pricing = { ...PRICING, rows: PRICING.rows.map((row) => ({ ...row, undecided: false })) };
