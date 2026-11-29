import { diffDays, monthKey } from "./dates";
import type { Category, Obligation, Transaction } from "./types";

export interface ObligationGroups {
  overdue: Obligation[];
  next7: Obligation[];
  later: Obligation[];
}

/** Unpaid obligations grouped for the Home screen, each group sorted by due date. */
export function groupObligations(obligations: readonly Obligation[], today: string): ObligationGroups {
  const open = obligations
    .filter((o) => o.paidAt === null)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return {
    overdue: open.filter((o) => diffDays(o.dueDate, today) < 0),
    next7: open.filter((o) => {
      const days = diffDays(o.dueDate, today);
      return days >= 0 && days <= 7;
    }),
    later: open.filter((o) => diffDays(o.dueDate, today) > 7),
  };
}

export interface MonthSummary {
  spentAgorot: number;
  incomeAgorot: number;
  byCategory: { category: Category; agorot: number }[];
}

export function summarizeMonth(transactions: readonly Transaction[], today: string): MonthSummary {
  const key = monthKey(today);
  const inMonth = transactions.filter((t) => monthKey(t.date) === key);
  const totals = new Map<Category, number>();
  let spent = 0;
  let income = 0;
  for (const t of inMonth) {
    if (t.type === "income") {
      income += t.amountAgorot;
    } else {
      spent += t.amountAgorot;
      totals.set(t.category, (totals.get(t.category) ?? 0) + t.amountAgorot);
    }
  }
  const byCategory = [...totals.entries()]
    .map(([category, agorot]) => ({ category, agorot }))
    .sort((a, b) => b.agorot - a.agorot);
  return { spentAgorot: spent, incomeAgorot: income, byCategory };
}
