export type ObligationKind = "bill" | "i_owe" | "owed_to_me" | "subscription";
export type TransactionType = "expense" | "income";
export type EntryKind = ObligationKind | TransactionType;
export type Repeat = "none" | "weekly" | "monthly" | "yearly";
export type Category =
  | "groceries"
  | "transport"
  | "eating_out"
  | "health"
  | "housing"
  | "fun"
  | "other";

export const OBLIGATION_KINDS: readonly ObligationKind[] = ["bill", "i_owe", "owed_to_me", "subscription"];
export const ENTRY_KINDS: readonly EntryKind[] = ["bill", "expense", "income", "i_owe", "owed_to_me", "subscription"];
export const REPEATS: readonly Repeat[] = ["none", "weekly", "monthly", "yearly"];
export const CATEGORIES: readonly Category[] = [
  "groceries",
  "transport",
  "eating_out",
  "health",
  "housing",
  "fun",
  "other",
];

/** Mirrors the Prisma `Obligation` model. Money is integer agorot, dates are YYYY-MM-DD. */
export interface Obligation {
  id: string;
  kind: ObligationKind;
  name: string;
  amountAgorot: number;
  dueDate: string;
  repeat: Repeat;
  paidAt: string | null;
  /** Set when a subscription was marked cancelled. */
  cancelledAt: string | null;
  /** Installment plan, for example payment 2 of 4. */
  installmentNumber: number | null;
  installmentTotal: number | null;
  previousId: string | null;
}

/** Mirrors the Prisma `Transaction` model. */
export interface Transaction {
  id: string;
  type: TransactionType;
  name: string;
  amountAgorot: number;
  date: string;
  category: Category;
}

export interface EntryDraft {
  kind: EntryKind;
  name: string;
  amountAgorot: number;
  date: string;
  category: Category;
  repeat: Repeat;
  installmentNumber: number | null;
  installmentTotal: number | null;
}

export interface EditTarget {
  source: "obligation" | "transaction";
  id: string;
}

export function isObligationKind(kind: EntryKind): kind is ObligationKind {
  return kind === "bill" || kind === "i_owe" || kind === "owed_to_me" || kind === "subscription";
}

/** Savings goal, as the API returns it. */
export interface Goal {
  id: string;
  name: string;
  targetAgorot: number;
  savedAgorot: number;
  targetDate: string | null;
}

/** Monthly limit of one category. */
export interface Budget {
  id: string;
  category: Category;
  limitAgorot: number;
}
