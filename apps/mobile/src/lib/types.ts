export type ObligationKind = "bill" | "i_owe" | "owed_to_me";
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

export const OBLIGATION_KINDS: readonly ObligationKind[] = ["bill", "i_owe", "owed_to_me"];
export const ENTRY_KINDS: readonly EntryKind[] = ["bill", "expense", "income", "i_owe", "owed_to_me"];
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
}

export interface EditTarget {
  source: "obligation" | "transaction";
  id: string;
}

export function isObligationKind(kind: EntryKind): kind is ObligationKind {
  return kind === "bill" || kind === "i_owe" || kind === "owed_to_me";
}
