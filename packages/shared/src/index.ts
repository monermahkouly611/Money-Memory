import { z } from "zod";
import { parseISODate } from "./dates.js";

export * from "./dates.js";

export const localeSchema = z.enum(["he", "ar", "en"]);
export type Locale = z.infer<typeof localeSchema>;

export const repeatSchema = z.enum(["none", "weekly", "monthly", "yearly"]);
export const obligationKindSchema = z.enum(["bill", "i_owe", "owed_to_me"]);
export const transactionTypeSchema = z.enum(["expense", "income"]);
export const categorySchema = z.enum([
  "groceries",
  "transport",
  "eating_out",
  "health",
  "housing",
  "fun",
  "other",
]);

/** Money is always integer agorot (ILS cents). Never floats. */
export const amountAgorotSchema = z.number().int().positive();

/** YYYY-MM-DD */
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const healthResponseSchema = z.literal("ok");

const realIsoDate = isoDateSchema.refine((value) => parseISODate(value) !== null, "invalid_date");

const MAX_AGOROT = 2_000_000_000;
const nameSchema = z.string().trim().min(1).max(120);

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const codeSchema = z.string().regex(/^\d{6}$/);

export const requestCodeBodySchema = z.object({ email: emailSchema });
export const verifyCodeBodySchema = z.object({ email: emailSchema, code: codeSchema });
export const signupBodySchema = z.object({
  signupToken: z.string().min(10).max(2000),
  ageConfirmed: z.literal(true),
  acceptedTerms: z.literal(true),
  locale: localeSchema.default("he"),
});
export const updateMeBodySchema = z.object({ locale: localeSchema });

export const obligationInputSchema = z.object({
  kind: obligationKindSchema,
  name: nameSchema,
  amountAgorot: amountAgorotSchema.max(MAX_AGOROT),
  dueDate: realIsoDate,
  repeat: repeatSchema.default("none"),
});
export type ObligationInput = z.infer<typeof obligationInputSchema>;

export const transactionInputSchema = z.object({
  type: transactionTypeSchema,
  name: nameSchema,
  amountAgorot: amountAgorotSchema.max(MAX_AGOROT),
  date: realIsoDate,
  category: categorySchema.default("other"),
});
export type TransactionInput = z.infer<typeof transactionInputSchema>;

/** Shapes the API returns (dates are YYYY-MM-DD, timestamps are ISO strings). */
export interface ObligationDto {
  id: string;
  kind: z.infer<typeof obligationKindSchema>;
  name: string;
  amountAgorot: number;
  dueDate: string;
  repeat: z.infer<typeof repeatSchema>;
  paidAt: string | null;
  previousId: string | null;
}

export interface TransactionDto {
  id: string;
  type: z.infer<typeof transactionTypeSchema>;
  name: string;
  amountAgorot: number;
  date: string;
  category: z.infer<typeof categorySchema>;
}

export type VerifyCodeResponse =
  | { status: "signed_in"; token: string }
  | { status: "consent_required"; signupToken: string };

/** Answer of every list endpoint. */
export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

/** Shape of every error answer from the API. */
export interface ApiErrorBody {
  error: { code: string; message: string };
}

/** ?page=1&limit=50. Lists never return more than 100 rows at once. */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
