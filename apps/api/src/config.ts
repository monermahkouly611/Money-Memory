import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(16),
  APP_ENV: z.enum(["development", "staging", "production"]).default("development"),
  ALLOW_DEV_CODE: z.enum(["true", "false"]).default("false"),
  EMAIL_PROVIDER_API_KEY: z.string().default(""),
  EMAIL_FROM: z.string().default(""),
  TERMS_VERSION: z.string().min(1).default("dev"),
  PRIVACY_VERSION: z.string().min(1).default("dev"),
});

export interface Config {
  port: number;
  databaseUrl: string;
  sessionSecret: string;
  appEnv: "development" | "staging" | "production";
  /** When true every sign-in code is the fixed DEV_CODE and no email is sent. Never allowed in production. */
  devCodeEnabled: boolean;
  emailApiKey: string;
  emailFrom: string;
  termsVersion: string;
  privacyVersion: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.parse(env);
  const devCodeEnabled = parsed.ALLOW_DEV_CODE === "true";
  if (devCodeEnabled && parsed.APP_ENV === "production") {
    throw new Error("ALLOW_DEV_CODE must not be enabled when APP_ENV=production");
  }
  return {
    port: parsed.PORT,
    databaseUrl: parsed.DATABASE_URL,
    sessionSecret: parsed.SESSION_SECRET,
    appEnv: parsed.APP_ENV,
    devCodeEnabled,
    emailApiKey: parsed.EMAIL_PROVIDER_API_KEY,
    emailFrom: parsed.EMAIL_FROM,
    termsVersion: parsed.TERMS_VERSION,
    privacyVersion: parsed.PRIVACY_VERSION,
  };
}
