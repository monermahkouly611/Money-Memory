import { z } from "zod";

/** Languages the app supports. Hebrew is the default. */
export const localeSchema = z.enum(["he", "ar", "en"]);
export type Locale = z.infer<typeof localeSchema>;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

/** POST /auth/request-code */
export const requestCodeBodySchema = z.object({
  email: emailSchema,
});
export type RequestCodeBody = z.infer<typeof requestCodeBodySchema>;

/** Signup confirmations: both must be literally true (never pre-ticked, never implied). */
export const signupBodySchema = z.object({
  ageConfirmed: z.literal(true),
  acceptTerms: z.literal(true),
  locale: localeSchema.optional(),
});
export type SignupBody = z.infer<typeof signupBodySchema>;

/** POST /auth/verify-code */
export const verifyCodeBodySchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/),
  signup: signupBodySchema.optional(),
});
export type VerifyCodeBody = z.infer<typeof verifyCodeBodySchema>;

/** Stable error codes returned as { error: code }. Never display text. */
export type ApiErrorCode =
  | "invalid_request"
  | "code_invalid"
  | "code_expired"
  | "code_blocked"
  | "signup_required"
  | "unauthorized"
  | "internal_error";

export interface ApiErrorResponse {
  error: ApiErrorCode;
}

export interface VerifyCodeResponse {
  token: string;
}

export interface MeResponse {
  email: string;
  locale: Locale;
}

/** Validates the environment variables the api needs at startup (fail fast). */
export const apiEnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.url(),
  SESSION_SECRET: z.string().min(32),
  TERMS_VERSION: z.string().min(1),
  PRIVACY_VERSION: z.string().min(1),
  EMAIL_PROVIDER: z.enum(["dev-file", "test"]),
  NODE_ENV: z.string().optional(),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;
