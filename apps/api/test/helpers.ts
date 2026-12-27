import request from "supertest";
import { createApp } from "../src/app.js";
import type { BillingProvider } from "../src/billing/provider.js";
import type { Config } from "../src/config.js";
import { createFakeDb } from "./fakeDb.js";

export const testConfig: Config = {
  port: 0,
  databaseUrl: "x",
  sessionSecret: "test-secret-test-secret",
  appEnv: "development",
  devCodeEnabled: false,
  emailApiKey: "",
  emailFrom: "",
  emailTransport: "resend",
  gmail: { clientId: "", clientSecret: "", refreshToken: "" },
  contactTo: "owner@example.com",
  salesOpen: false,
  termsVersion: "t1",
  privacyVersion: "p1",
  legal: {
    name: "Test Ltd",
    id: "123456789",
    address: "1 Test St, Tel Aviv",
    email: "privacy@example.com",
    emailProvider: "Test Mail",
    effectiveDate: "2026-12-15",
  },
  trustProxyHops: null,
};

export function setup(overrides: Partial<Config> = {}, {
  failSends = 0,
  delayMs = 0,
  log = () => undefined,
  billingProviders = [],
}: { failSends?: number; delayMs?: number; log?: (line: string) => void; billingProviders?: BillingProvider[] } = {}) {
  let failuresLeft = failSends;
  const sent: { to: string; code: string }[] = [];
  const contacts: { replyTo: string; message: string }[] = [];
  const fake = createFakeDb({ delayMs });
  const app = createApp({
    db: fake.db,
    config: { ...testConfig, ...overrides },
    log,
    billingProviders,
    sendLoginCode: async (to, code) => {
      if (failuresLeft > 0) {
        failuresLeft -= 1;
        throw new Error("email_provider_error_500");
      }
      sent.push({ to, code });
    },
    sendContactMessage: async (input) => {
      contacts.push(input);
    },
  });
  return { app, sent, contacts, ...fake };
}

/** Full sign-up flow; returns the session token. */
export async function signUp(ctx: ReturnType<typeof setup>, email: string): Promise<string> {
  await request(ctx.app).post("/v1/auth/request-code").send({ email }).expect(204);
  const code = ctx.sent[ctx.sent.length - 1]?.code ?? "";
  const verified = await request(ctx.app).post("/v1/auth/verify").send({ email, code }).expect(200);
  const signup = await request(ctx.app)
    .post("/v1/auth/signup")
    .send({ signupToken: verified.body.signupToken, ageConfirmed: true, acceptedTerms: true, acceptedFinancial: true, locale: "he" })
    .expect(201);
  return signup.body.token as string;
}
