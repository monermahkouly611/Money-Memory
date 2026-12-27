import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(16),
  // Render sets this to "true" on every service it runs.
  RENDER: z.string().default(""),
  APP_ENV: z.enum(["development", "staging", "production"]).default("development"),
  ALLOW_DEV_CODE: z.enum(["true", "false"]).default("false"),
  // Which service sends email over HTTPS: "resend" (EMAIL_PROVIDER_API_KEY) or "gmail" (the GMAIL_* values).
  // Both use port 443, which Render's free plan allows (SMTP ports are blocked there).
  EMAIL_TRANSPORT: z.enum(["resend", "gmail"]).default("resend"),
  EMAIL_PROVIDER_API_KEY: z.string().default(""),
  GMAIL_CLIENT_ID: z.string().default(""),
  GMAIL_CLIENT_SECRET: z.string().default(""),
  GMAIL_REFRESH_TOKEN: z.string().default(""),
  EMAIL_FROM: z.string().default(""),
  // Inbox that receives contact-form messages. Empty = the contact form answers 503.
  CONTACT_TO: z.string().default(""),
  // Whether the paid plan is sold. The start is refused while something is missing (src/billing/ready.ts).
  SALES_OPEN: z.enum(["true", "false"]).default("false"),
  TERMS_VERSION: z.string().min(1).default("dev"),
  PRIVACY_VERSION: z.string().min(1).default("dev"),
  // Who runs the service. Shown on the public legal pages. Required when APP_ENV=production.
  LEGAL_NAME: z.string().default(""),
  LEGAL_ID: z.string().default(""),
  LEGAL_ADDRESS: z.string().default(""),
  PRIVACY_EMAIL: z.string().default(""),
  LEGAL_EMAIL_PROVIDER: z.string().default(""),
  LEGAL_EFFECTIVE_DATE: z.string().default(""),
  // How many proxies stand in front of the server, 0 to 5. Empty = no limits per network address.
  // Read as text: converting first would turn an empty value into 0.
  TRUST_PROXY_HOPS: z
    .string()
    .trim()
    .regex(/^[0-5]?$/, "TRUST_PROXY_HOPS must be empty or a whole number from 0 to 5")
    .default(""),
});

/** Business details printed on the privacy policy, terms and accessibility statement. */
export interface LegalConfig {
  name: string;
  id: string;
  address: string;
  email: string;
  emailProvider: string;
  effectiveDate: string;
}

export interface Config {
  port: number;
  databaseUrl: string;
  sessionSecret: string;
  appEnv: "development" | "staging" | "production";
  /** When true every sign-in code is the fixed DEV_CODE and no email is sent. Never allowed in production or on Render. */
  devCodeEnabled: boolean;
  emailTransport: "resend" | "gmail";
  emailApiKey: string;
  gmail: { clientId: string; clientSecret: string; refreshToken: string };
  emailFrom: string;
  /** Inbox for contact-form messages; empty turns the contact form off. */
  contactTo: string;
  /** The paid plan is sold. False: every existing feature is open to everyone. */
  salesOpen: boolean;
  termsVersion: string;
  privacyVersion: string;
  legal: LegalConfig;
  /** Proxies to trust when reading the caller's address. Null turns the limits per address off. */
  trustProxyHops: number | null;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.parse(env);
  const devCodeEnabled = parsed.ALLOW_DEV_CODE === "true";
  if (devCodeEnabled && parsed.APP_ENV === "production") {
    throw new Error("ALLOW_DEV_CODE must not be enabled when APP_ENV=production");
  }
  if (devCodeEnabled && parsed.RENDER === "true") {
    throw new Error("ALLOW_DEV_CODE is for a local computer only: anyone could sign in on a public server");
  }
  const legal: LegalConfig = {
    name: parsed.LEGAL_NAME.trim(),
    id: parsed.LEGAL_ID.trim(),
    address: parsed.LEGAL_ADDRESS.trim(),
    email: parsed.PRIVACY_EMAIL.trim(),
    emailProvider: parsed.LEGAL_EMAIL_PROVIDER.trim(),
    effectiveDate: parsed.LEGAL_EFFECTIVE_DATE.trim(),
  };
  if (parsed.APP_ENV === "production") {
    // Never publish a privacy policy with blanks in it.
    // Name the env vars, not the internal keys, so the message says exactly what to set in Render.
    const envNames: Record<keyof LegalConfig, string> = {
      name: "LEGAL_NAME",
      id: "LEGAL_ID",
      address: "LEGAL_ADDRESS",
      email: "PRIVACY_EMAIL",
      emailProvider: "LEGAL_EMAIL_PROVIDER",
      effectiveDate: "LEGAL_EFFECTIVE_DATE",
    };
    const missing = (Object.keys(envNames) as (keyof LegalConfig)[])
      .filter((key) => legal[key].length === 0)
      .map((key) => envNames[key]);
    if (missing.length > 0) {
      throw new Error(`Legal details are required when APP_ENV=production: ${missing.join(", ")}`);
    }
  }
  return {
    port: parsed.PORT,
    databaseUrl: parsed.DATABASE_URL,
    sessionSecret: parsed.SESSION_SECRET,
    appEnv: parsed.APP_ENV,
    devCodeEnabled,
    emailTransport: parsed.EMAIL_TRANSPORT,
    emailApiKey: parsed.EMAIL_PROVIDER_API_KEY,
    gmail: {
      clientId: parsed.GMAIL_CLIENT_ID.trim(),
      clientSecret: parsed.GMAIL_CLIENT_SECRET.trim(),
      refreshToken: parsed.GMAIL_REFRESH_TOKEN.trim(),
    },
    emailFrom: parsed.EMAIL_FROM,
    contactTo: parsed.CONTACT_TO.trim(),
    salesOpen: parsed.SALES_OPEN === "true",
    termsVersion: parsed.TERMS_VERSION,
    privacyVersion: parsed.PRIVACY_VERSION,
    legal,
    trustProxyHops: parsed.TRUST_PROXY_HOPS === "" ? null : Number(parsed.TRUST_PROXY_HOPS),
  };
}
