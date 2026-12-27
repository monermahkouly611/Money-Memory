import { addDays, diffDays, monthKey } from "./dates";
import { cashFlow, lastDayOfMonth, paymentsThisMonth, summarizeMonth, type Payment } from "./summary";
import type { Obligation, Transaction } from "./types";

/** Days of spending history needed before the app predicts everyday spending. */
export const HISTORY_DAYS_NEEDED = 30;
const HISTORY_WINDOW_DAYS = 90;

export interface ForecastPoint {
  date: string;
  /** Expected money left at the end of that day. */
  leftAgorot: number;
  /** Payments on that day. A repeating item is on each of its days, and every missed payment is counted today. */
  due: Payment[];
}

export interface Forecast {
  /** Income this month, minus spending so far, minus everything still due this month. */
  freeAgorot: number;
  /** `freeAgorot` split over today and the days left in the month. Never negative. */
  perDayAgorot: number;
  daysLeft: number;
  endDate: string;
  /** True when no income was entered this month, so "left to spend" would be misleading. */
  incomeMissing: boolean;
  /** Usual everyday spending per day, or null while there is too little history. */
  usualPerDayAgorot: number | null;
  /** Days of history still missing before everyday spending can be predicted. */
  historyDaysMissing: number;
  /** Expected money left on the last day of the month. */
  endAgorot: number;
  points: ForecastPoint[];
}

/** Average everyday spending per day, from the days before today (at most 90). Bills are not part of it. */
export function usualSpending(
  transactions: readonly Transaction[],
  today: string,
): { perDayAgorot: number | null; daysMissing: number } {
  const past = transactions.filter((t) => t.type === "expense" && t.date < today);
  const first = past.reduce<string | null>((min, t) => (min === null || t.date < min ? t.date : min), null);
  const days = first === null ? 0 : Math.min(HISTORY_WINDOW_DAYS, diffDays(today, first));
  if (days < HISTORY_DAYS_NEEDED) return { perDayAgorot: null, daysMissing: HISTORY_DAYS_NEEDED - days };
  const from = addDays(today, -days);
  const total = past.filter((t) => t.date >= from).reduce((sum, t) => sum + t.amountAgorot, 0);
  return { perDayAgorot: Math.round(total / days), daysMissing: 0 };
}

export function forecastMonth(
  transactions: readonly Transaction[],
  obligations: readonly Obligation[],
  today: string,
): Forecast {
  const month = summarizeMonth(transactions, obligations, today);
  const flow = cashFlow(month, obligations, today);
  const endDate = lastDayOfMonth(monthKey(today));
  const daysLeft = diffDays(endDate, today) + 1;
  const usual = usualSpending(transactions, today);
  const toPay = paymentsThisMonth(obligations, today);

  const points: ForecastPoint[] = [];
  let left = flow.bufferAgorot;
  for (let i = 0; i < daysLeft; i += 1) {
    const date = addDays(today, i);
    const due = toPay.filter((p) => (i === 0 ? p.date <= today : p.date === date));
    left -= due.reduce((sum, p) => sum + p.obligation.amountAgorot, 0);
    // Today's spending is already in the totals, so the usual amount starts tomorrow.
    if (i > 0) left -= usual.perDayAgorot ?? 0;
    points.push({ date, leftAgorot: left, due });
  }

  return {
    freeAgorot: flow.freeAgorot,
    perDayAgorot: Math.max(0, Math.floor(flow.freeAgorot / daysLeft)),
    daysLeft,
    endDate,
    incomeMissing: month.incomeAgorot === 0,
    usualPerDayAgorot: usual.perDayAgorot,
    historyDaysMissing: usual.daysMissing,
    endAgorot: left,
    points,
  };
}

export interface AffordAnswer {
  /** yes: fits even with usual spending. tight: bills are covered but everyday spending is not. no: bills would not be covered. */
  verdict: "yes" | "tight" | "no";
  /** Expected money left at the end of the month after the purchase. */
  leftAgorot: number;
  /** Whether usual everyday spending is part of `leftAgorot`. */
  usesHistory: boolean;
}

export function canAfford(forecast: Forecast, priceAgorot: number): AffordAnswer {
  const leftAgorot = forecast.endAgorot - priceAgorot;
  const usesHistory = forecast.usualPerDayAgorot !== null;
  if (leftAgorot >= 0) return { verdict: "yes", leftAgorot, usesHistory };
  return { verdict: forecast.freeAgorot - priceAgorot >= 0 ? "tight" : "no", leftAgorot, usesHistory };
}
