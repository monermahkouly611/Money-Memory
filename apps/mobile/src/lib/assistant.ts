import { diffDays } from "./dates";
import {
  budgetRows,
  groupObligations,
  isOpen,
  subscriptionStats,
  summarizeMonth,
  type BudgetRow,
  type SubscriptionStats,
} from "./summary";
import { CATEGORIES, type Budget, type Category, type Goal, type Obligation, type Transaction } from "./types";

export type Intent = "spending" | "budget" | "due" | "owed" | "goals" | "subs" | "help";

/** Keywords per question type, in English, Hebrew and Arabic. */
const KEYWORDS: ReadonlyArray<readonly [Intent, RegExp]> = [
  ["subs", /(subscri|netflix|spotify|מנוי|اشتراك)/i],
  ["goals", /(goal|saving|saved|fund|חיסכון|יעד|חסכתי|هدف|ادخار|توفير)/i],
  ["owed", /(owe me|owes me|who owes|debt|חייב לי|חייבים לי|חובות|مدين لي|يدين لي|ديون)/i],
  ["budget", /(budget|limit|תקציב|מסגרת|ميزانية|حد)/i],
  ["due", /(due|overdue|late|bill|pay|upcoming|לשלם|חשבונות|איחור|מועד|فاتورة|متأخر|مستحق)/i],
  ["spending", /(spen|where|money go|breakdown|category|expens|הוצא|כסף|פירוט|קטגור|أنفق|مصروف|فئة|وين)/i],
];

export function detectIntent(text: string): Intent {
  const clean = text.trim();
  if (clean.length === 0) return "help";
  for (const [intent, pattern] of KEYWORDS) {
    if (pattern.test(clean)) return intent;
  }
  return "help";
}

export interface AssistantData {
  today: string;
  obligations: readonly Obligation[];
  transactions: readonly Transaction[];
  budgets: readonly Budget[];
  goals: readonly Goal[];
}

export type Answer =
  | {
      intent: "spending";
      spentAgorot: number;
      billsPaidAgorot: number;
      incomeAgorot: number;
      rows: { category: Category; agorot: number; percent: number }[];
    }
  | { intent: "budget"; rows: BudgetRow[]; limitAgorot: number; spentAgorot: number }
  | { intent: "due"; overdue: Obligation[]; soon: Obligation[] }
  | { intent: "owed"; items: Obligation[]; totalAgorot: number }
  | { intent: "goals"; goals: Goal[] }
  | { intent: "subs"; stats: SubscriptionStats }
  | { intent: "help" };

/** Every answer is computed from the person's own entries on the phone. Nothing is sent anywhere. */
export function answerFor(intent: Intent, data: AssistantData): Answer {
  switch (intent) {
    case "spending": {
      const month = summarizeMonth(data.transactions, data.obligations, data.today);
      const rows = month.byCategory.slice(0, 5).map((row) => ({
        ...row,
        percent: month.spentAgorot === 0 ? 0 : Math.round((row.agorot / month.spentAgorot) * 100),
      }));
      return { intent, spentAgorot: month.spentAgorot, billsPaidAgorot: month.billsPaidAgorot, incomeAgorot: month.incomeAgorot, rows };
    }
    case "budget": {
      const month = summarizeMonth(data.transactions, data.obligations, data.today);
      const rows = budgetRows(CATEGORIES, data.budgets, month).filter((row) => row.limitAgorot !== null);
      const limit = rows.reduce((sum, row) => sum + (row.limitAgorot ?? 0), 0);
      const spent = rows.reduce((sum, row) => sum + row.spentAgorot, 0);
      return { intent, rows, limitAgorot: limit, spentAgorot: spent };
    }
    case "due": {
      const groups = groupObligations(data.obligations, data.today);
      const soon = groups.next7.filter((o) => o.kind !== "owed_to_me");
      return { intent, overdue: groups.overdue.filter((o) => o.kind !== "owed_to_me"), soon };
    }
    case "owed": {
      const items = data.obligations.filter((o) => isOpen(o) && o.kind === "owed_to_me");
      items.sort((a, b) => diffDays(a.dueDate, data.today) - diffDays(b.dueDate, data.today));
      return { intent, items, totalAgorot: items.reduce((sum, o) => sum + o.amountAgorot, 0) };
    }
    case "goals":
      return { intent, goals: [...data.goals] };
    case "subs":
      return { intent, stats: subscriptionStats(data.obligations) };
    case "help":
      return { intent: "help" };
  }
}

/** The suggested questions under the chat. */
export const SUGGESTED: readonly Intent[] = ["spending", "budget", "due", "owed", "goals", "subs"];
