import { diffDays } from "./dates";
import { canAfford, forecastMonth, type AffordAnswer, type Forecast } from "./forecast";
import { findInsights, type Insight } from "./insights";
import type { Intent } from "./questions";
import {
  budgetRows,
  debtStats,
  groupObligations,
  isOpen,
  subscriptionStats,
  summarizeMonth,
  type BudgetRow,
  type SubscriptionStats,
} from "./summary";
import { CATEGORIES, type Budget, type Category, type Goal, type Obligation, type Transaction } from "./types";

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
  | { intent: "left"; forecast: Forecast }
  | { intent: "afford"; forecast: Forecast; priceAgorot: number | null; result: AffordAnswer | null }
  | { intent: "today"; items: Transaction[]; totalAgorot: number }
  | { intent: "iOwe"; items: Obligation[]; totalAgorot: number }
  | { intent: "save"; insights: Insight[]; over: BudgetRow[]; subsYearlyAgorot: number }
  | { intent: "help" };

/** Every answer is computed from the person's own entries on the phone. Nothing is sent anywhere. */
export function answerFor(intent: Intent | "help", data: AssistantData, priceAgorot: number | null = null): Answer {
  switch (intent) {
    case "left":
      return { intent, forecast: forecastMonth(data.transactions, data.obligations, data.today) };
    case "afford": {
      const forecast = forecastMonth(data.transactions, data.obligations, data.today);
      return { intent, forecast, priceAgorot, result: priceAgorot === null ? null : canAfford(forecast, priceAgorot) };
    }
    case "today": {
      const items = data.transactions.filter((t) => t.type === "expense" && t.date === data.today);
      return { intent, items, totalAgorot: items.reduce((sum, t) => sum + t.amountAgorot, 0) };
    }
    case "iOwe": {
      const stats = debtStats(data.obligations);
      return { intent, items: stats.debts, totalAgorot: stats.debtsAgorot };
    }
    case "save": {
      const month = summarizeMonth(data.transactions, data.obligations, data.today);
      const over = budgetRows(CATEGORIES, data.budgets, month).filter((r) => (r.usedPercent ?? 0) > 100);
      return {
        intent,
        insights: findInsights(data.transactions, data.obligations, data.today),
        over,
        subsYearlyAgorot: subscriptionStats(data.obligations).yearlyAgorot,
      };
    }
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
    default:
      return { intent: "help" };
  }
}
