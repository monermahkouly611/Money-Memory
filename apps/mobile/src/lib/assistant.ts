import { addDays, diffDays, nextDueDate, parseISODate } from "./dates";
import { canAfford, forecastMonth, type AffordAnswer, type Forecast } from "./forecast";
import { risingExpenses, suggestLimits, type LimitSuggestions, type Rising } from "./history";
import { findInsights, type Insight } from "./insights";
import { namesOtherPeriod, type Intent } from "./questions";
import {
  budgetRows,
  debtStats,
  isOpen,
  needsAttention,
  subscriptionStats,
  summarizeMonth,
  yearlyEquivalent,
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
  | { intent: "due"; overdue: Obligation[]; soon: Obligation[]; totalAgorot: number }
  | { intent: "owed"; items: Obligation[]; totalAgorot: number }
  | { intent: "goals"; goals: Goal[] }
  | { intent: "subs"; stats: SubscriptionStats }
  | { intent: "left"; forecast: Forecast }
  | { intent: "afford"; forecast: Forecast; priceAgorot: number | null; result: AffordAnswer | null }
  | { intent: "today"; items: Transaction[]; totalAgorot: number }
  | { intent: "iOwe"; items: Obligation[]; totalAgorot: number }
  | { intent: "save"; insights: Insight[]; over: BudgetRow[]; subsYearlyAgorot: number }
  | ({ intent: "rising" } & Rising)
  | {
      intent: "saveAmount";
      forecast: Forecast;
      amountAgorot: number | null;
      result: AffordAnswer | null;
      /** What is expected to be left without saving, in whole shekels. Null when nothing is. */
      leftAgorot: number | null;
      /** True when money sits in a savings goal. */
      hasSavedGoals: boolean;
    }
  | { intent: "nextWeek"; from: string; to: string; payments: Payment[]; totalAgorot: number }
  | { intent: "subsYear"; items: { id: string; name: string; yearlyAgorot: number }[]; totalAgorot: number }
  | ({ intent: "limits" } & LimitSuggestions)
  | { intent: HowIntent }
  | { intent: "unsure" | "unknown"; nearest: Intent[] };

export type HowIntent = "howAddBill" | "howReminders" | "howLanguage" | "howExport" | "howPayEarly";

/** Answers that only speak about the current month. */
const THIS_MONTH_ONLY: readonly Intent[] = ["spending", "left", "budget", "afford", "saveAmount", "today"];

/** True when the question names another period and the answer can only be about this month. */
export function needsMonthNote(question: string, intent: Intent, today: string): boolean {
  return THIS_MONTH_ONLY.includes(intent) && namesOtherPeriod(question, today);
}

export interface Payment {
  obligation: Obligation;
  /** The day this payment falls due. A repeating item can have later days than the one it is saved with. */
  date: string;
}

/** The day of month of the first item in a repeating series, as the server finds it. */
function anchorDay(item: Obligation, all: readonly Obligation[]): number {
  const seen = new Set<string>([item.id]);
  let anchor = item;
  while (anchor.previousId !== null && !seen.has(anchor.previousId)) {
    const previous = all.find((o) => o.id === anchor.previousId);
    if (!previous) break;
    seen.add(previous.id);
    anchor = previous;
  }
  return parseISODate(anchor.dueDate)?.d ?? 1;
}

/** Everything to pay between two days, both included. Money owed to me is not a payment. */
export function paymentsBetween(obligations: readonly Obligation[], from: string, to: string): Payment[] {
  const found: Payment[] = [];
  for (const o of obligations) {
    if (!isOpen(o) || o.kind === "owed_to_me") continue;
    const day = anchorDay(o, obligations);
    // A payment plan stops at its last payment.
    let left = o.installmentTotal === null ? Infinity : o.installmentTotal - (o.installmentNumber ?? 1) + 1;
    for (let date = o.dueDate; date <= to && left > 0; date = nextDueDate(day, date, o.repeat)) {
      if (date >= from) found.push({ obligation: o, date });
      if (o.repeat === "none") break;
      left -= 1;
    }
  }
  return found.sort((a, b) => a.date.localeCompare(b.date));
}

/** The coming Sunday to Saturday. On a Sunday that is the week after the one that starts today. */
export function nextWeek(today: string): { from: string; to: string } {
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const from = addDays(today, 7 - weekday);
  return { from, to: addDays(from, 6) };
}

/** False for an answer that shows no figure, so there is no estimate to warn about. */
export function hasFigure(answer: Answer): boolean {
  switch (answer.intent) {
    case "left":
      return !answer.forecast.incomeMissing;
    case "afford":
    case "saveAmount":
      return answer.result !== null && !answer.forecast.incomeMissing;
    case "rising":
      return (answer.lastMonth?.lines.length ?? 0) + answer.thisMonth.length + answer.payments.length > 0;
    case "limits":
      return answer.rows.length > 0;
    case "subsYear":
      return answer.items.length > 0;
    default:
      return true;
  }
}

/** Every answer is computed from the person's own entries on the phone. Nothing is sent anywhere. */
export function answerFor(intent: Intent, data: AssistantData, priceAgorot: number | null = null): Answer {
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
      // The same items Home shows as needing attention: one just paid ahead is left out.
      const items = needsAttention(data.obligations, data.today).filter((o) => o.kind !== "owed_to_me");
      return {
        intent,
        overdue: items.filter((o) => o.dueDate < data.today),
        soon: items.filter((o) => o.dueDate >= data.today),
        totalAgorot: items.reduce((sum, o) => sum + o.amountAgorot, 0),
      };
    }
    case "nextWeek": {
      const week = nextWeek(data.today);
      // Late items are not in this total: they were due before the week and show under the "due" question.
      const payments = paymentsBetween(data.obligations, week.from, week.to);
      return { intent, ...week, payments, totalAgorot: payments.reduce((sum, p) => sum + p.obligation.amountAgorot, 0) };
    }
    case "subsYear": {
      const items = subscriptionStats(data.obligations)
        .active.map((o) => ({ id: o.id, name: o.name, yearlyAgorot: yearlyEquivalent(o) }))
        .sort((a, b) => b.yearlyAgorot - a.yearlyAgorot);
      return { intent, items, totalAgorot: items.reduce((sum, x) => sum + x.yearlyAgorot, 0) };
    }
    case "saveAmount": {
      const forecast = forecastMonth(data.transactions, data.obligations, data.today);
      const left = Math.floor(forecast.endAgorot / 100) * 100;
      return {
        intent,
        forecast,
        amountAgorot: priceAgorot,
        result: priceAgorot === null ? null : canAfford(forecast, priceAgorot),
        leftAgorot: left > 0 ? left : null,
        hasSavedGoals: data.goals.some((g) => g.savedAgorot > 0),
      };
    }
    case "rising":
      return { intent, ...risingExpenses(data.transactions, data.obligations, data.today) };
    case "limits":
      return { intent, ...suggestLimits(data.transactions, data.budgets, data.today) };
    case "howAddBill":
    case "howReminders":
    case "howLanguage":
    case "howExport":
    case "howPayEarly":
      return { intent };
    case "owed": {
      const items = data.obligations.filter((o) => isOpen(o) && o.kind === "owed_to_me");
      items.sort((a, b) => diffDays(a.dueDate, data.today) - diffDays(b.dueDate, data.today));
      return { intent, items, totalAgorot: items.reduce((sum, o) => sum + o.amountAgorot, 0) };
    }
    case "goals":
      return { intent, goals: [...data.goals] };
    case "subs":
      return { intent, stats: subscriptionStats(data.obligations) };
  }
}
