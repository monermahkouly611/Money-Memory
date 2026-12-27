import { z } from "zod";
import { parseISODate } from "./dates.js";

export * from "./dates.js";
export * from "./pricing.js";

export const localeSchema = z.enum(["he", "ar", "en"]);
export type Locale = z.infer<typeof localeSchema>;

export const repeatSchema = z.enum(["none", "weekly", "monthly", "yearly"]);
export const obligationKindSchema = z.enum(["bill", "i_owe", "owed_to_me", "subscription"]);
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
/** Longest name the server accepts. The app's name fields stop there. */
export const NAME_MAX = 120;
const nameSchema = z.string().trim().min(1).max(NAME_MAX);

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const codeSchema = z.string().regex(/^\d{6}$/);

export const requestCodeBodySchema = z.object({ email: emailSchema });
export const verifyCodeBodySchema = z.object({ email: emailSchema, code: codeSchema });
export const signupBodySchema = z.object({
  signupToken: z.string().min(10).max(2000),
  ageConfirmed: z.literal(true),
  acceptedTerms: z.literal(true),
  /** Separate explicit consent to keep the financial data the user enters (sensitive data). */
  acceptedFinancial: z.literal(true),
  locale: localeSchema.default("he"),
});
export const updateMeBodySchema = z.object({ locale: localeSchema });

/** Contact form: a signed-in person writes to the app's owner. The reply goes to the account's email. */
export const CONTACT_MESSAGE_MIN = 10;
export const CONTACT_MESSAGE_MAX = 2000;
export const contactBodySchema = z.object({
  message: z.string().trim().min(CONTACT_MESSAGE_MIN).max(CONTACT_MESSAGE_MAX),
});
export type ContactBody = z.infer<typeof contactBodySchema>;

export const obligationInputSchema = z
  .object({
    kind: obligationKindSchema,
    name: nameSchema,
    amountAgorot: amountAgorotSchema.max(MAX_AGOROT),
    dueDate: realIsoDate,
    repeat: repeatSchema.default("none"),
    /** Installment plan: payment number out of total (for example 2 of 4). Both or neither. */
    installmentNumber: z.number().int().min(1).max(120).nullish(),
    installmentTotal: z.number().int().min(2).max(120).nullish(),
  })
  .superRefine((value, ctx) => {
    const hasNumber = value.installmentNumber != null;
    const hasTotal = value.installmentTotal != null;
    if (hasNumber !== hasTotal) {
      ctx.addIssue({ code: "custom", message: "installments_incomplete", path: ["installmentTotal"] });
      return;
    }
    if (hasNumber && hasTotal) {
      if ((value.installmentNumber ?? 0) > (value.installmentTotal ?? 0)) {
        ctx.addIssue({ code: "custom", message: "installment_number_too_big", path: ["installmentNumber"] });
      }
      if (value.kind !== "i_owe" && value.kind !== "owed_to_me") {
        ctx.addIssue({ code: "custom", message: "installments_only_for_debts", path: ["kind"] });
      }
      if (value.repeat !== "monthly") {
        ctx.addIssue({ code: "custom", message: "installments_are_monthly", path: ["repeat"] });
      }
    }
    if (value.kind === "subscription" && value.repeat !== "monthly" && value.repeat !== "yearly") {
      ctx.addIssue({ code: "custom", message: "subscription_repeats", path: ["repeat"] });
    }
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
  /** Set when a subscription is marked cancelled. */
  cancelledAt: string | null;
  installmentNumber: number | null;
  installmentTotal: number | null;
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

/** Monthly limit for one spending category. One per category. */
export const budgetInputSchema = z.object({ limitAgorot: amountAgorotSchema.max(MAX_AGOROT) });
export type BudgetInput = z.infer<typeof budgetInputSchema>;
export interface BudgetDto {
  id: string;
  category: z.infer<typeof categorySchema>;
  limitAgorot: number;
}

export const categoryParamSchema = z.object({ category: categorySchema });

/** Savings goal, for example an emergency fund. */
export const goalInputSchema = z.object({
  name: nameSchema,
  targetAgorot: amountAgorotSchema.max(MAX_AGOROT),
  targetDate: realIsoDate.nullish(),
});
export type GoalInput = z.infer<typeof goalInputSchema>;
/** Money moved into the goal (positive) or taken back out (negative). */
export const goalDepositSchema = z.object({
  amountAgorot: z
    .number()
    .int()
    .refine((n) => n !== 0 && Math.abs(n) <= MAX_AGOROT, "invalid_amount"),
});
export type GoalDeposit = z.infer<typeof goalDepositSchema>;
export interface GoalDto {
  id: string;
  name: string;
  targetAgorot: number;
  savedAgorot: number;
  targetDate: string | null;
}
