import { addDays, diffDays, israelDate, monthKey, nextDueDate, parseISODate, toISODate } from "./dates";
import { payState } from "./pay";
import type { Budget, Category, Goal, Obligation, Transaction } from "./types";

/** Open items: not paid yet and, for subscriptions, not cancelled. */
export function isOpen(o: Obligation): boolean {
  return o.paidAt === null && o.cancelledAt === null;
}

export interface ObligationGroups {
  overdue: Obligation[];
  next7: Obligation[];
  later: Obligation[];
}

/** Open obligations grouped for the Home screen, each group sorted by due date. */
export function groupObligations(obligations: readonly Obligation[], today: string): ObligationGroups {
  const open = obligations.filter(isOpen).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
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
  /** All money out: spending plus the bills, subscriptions and debts marked paid. */
  spentAgorot: number;
  /** All money in: income plus debts that were paid back to me. */
  incomeAgorot: number;
  /** The part of `spentAgorot` that came from bills, subscriptions and debts. They have no category. */
  billsPaidAgorot: number;
  byCategory: { category: Category; agorot: number }[];
}

/** The day an obligation was paid (Israel time), or null while it is open. */
export function paidOn(o: Obligation): string | null {
  return o.paidAt === null ? null : israelDate(new Date(o.paidAt));
}

/** Totals for the month of `today`. */
export function summarizeMonth(
  transactions: readonly Transaction[],
  obligations: readonly Obligation[],
  today: string,
): MonthSummary {
  return summarizeMonthKey(transactions, obligations, monthKey(today));
}

/**
 * Totals for any month, given as "YYYY-MM". A paid bill counts as money out on the day it was paid: without it,
 * marking a bill paid would make the money left go up.
 */
export function summarizeMonthKey(
  transactions: readonly Transaction[],
  obligations: readonly Obligation[],
  key: string,
): MonthSummary {
  const inMonth = transactions.filter((t) => monthKey(t.date) === key);
  const totals = new Map<Category, number>();
  let spent = 0;
  let income = 0;
  let billsPaid = 0;
  for (const o of obligations) {
    const day = paidOn(o);
    if (day === null || monthKey(day) !== key) continue;
    if (o.kind === "owed_to_me") income += o.amountAgorot;
    else billsPaid += o.amountAgorot;
  }
  spent += billsPaid;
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
  return { spentAgorot: spent, incomeAgorot: income, billsPaidAgorot: billsPaid, byCategory };
}

/** "2026-12" shifted by whole months. */
export function shiftMonth(key: string, delta: number): string {
  const parts = key.split("-");
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const index = y * 12 + (m - 1) + delta;
  const ny = Math.floor(index / 12);
  const nm = (index % 12) + 1;
  return `${String(ny).padStart(4, "0")}-${String(nm).padStart(2, "0")}`;
}

export function monthNumber(key: string): number {
  return Number(key.split("-")[1]);
}

export function lastDayOfMonth(key: string): string {
  const parts = key.split("-");
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  return toISODate({ y, m, d: new Date(Date.UTC(y, m, 0)).getUTCDate() });
}

export interface CashFlow {
  /** Income minus spending so far this month. */
  bufferAgorot: number;
  /**
   * Payments of open bills, subscriptions and debts up to the end of this month. Every repeat in the month is counted,
   * and so is every missed one.
   */
  reservedAgorot: number;
  /** What is left after the reserved payments, repeats and missed payments included. Can be negative. */
  freeAgorot: number;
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

/** Everything still to pay up to the end of the month of `today`, missed payments included. */
export function paymentsThisMonth(obligations: readonly Obligation[], today: string): Payment[] {
  return paymentsBetween(obligations, "", lastDayOfMonth(monthKey(today)));
}

export function cashFlow(summary: MonthSummary, obligations: readonly Obligation[], today: string): CashFlow {
  const reserved = paymentsThisMonth(obligations, today).reduce((sum, p) => sum + p.obligation.amountAgorot, 0);
  const buffer = summary.incomeAgorot - summary.spentAgorot;
  return { bufferAgorot: buffer, reservedAgorot: reserved, freeAgorot: buffer - reserved };
}

/** Obligations that need action now: late ones first, then due within 7 days. One just paid ahead is left out. */
export function needsAttention(obligations: readonly Obligation[], today: string): Obligation[] {
  const groups = groupObligations(obligations, today);
  return [...groups.overdue, ...groups.next7].filter((o) => payState(o, obligations, today).state !== "paid");
}

// ---- subscriptions ----

/** What one payment costs per month. */
export function monthlyEquivalent(o: Obligation): number {
  if (o.repeat === "yearly") return Math.round(o.amountAgorot / 12);
  if (o.repeat === "weekly") return Math.round((o.amountAgorot * 52) / 12);
  return o.amountAgorot;
}

/** What one payment costs per year. */
export function yearlyEquivalent(o: Obligation): number {
  if (o.repeat === "yearly") return o.amountAgorot;
  if (o.repeat === "weekly") return o.amountAgorot * 52;
  return o.amountAgorot * 12;
}

export interface SubscriptionStats {
  active: Obligation[];
  cancelled: Obligation[];
  monthlyAgorot: number;
  yearlyAgorot: number;
  /** Money not spent per year because of cancelled subscriptions. */
  savedPerYearAgorot: number;
  nextRenewal: string | null;
}

export function subscriptionStats(obligations: readonly Obligation[]): SubscriptionStats {
  const subs = obligations.filter((o) => o.kind === "subscription" && o.paidAt === null);
  const active = subs.filter((o) => o.cancelledAt === null).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const cancelled = subs.filter((o) => o.cancelledAt !== null);
  return {
    active,
    cancelled,
    monthlyAgorot: active.reduce((sum, o) => sum + monthlyEquivalent(o), 0),
    yearlyAgorot: active.reduce((sum, o) => sum + yearlyEquivalent(o), 0),
    savedPerYearAgorot: cancelled.reduce((sum, o) => sum + yearlyEquivalent(o), 0),
    nextRenewal: active[0]?.dueDate ?? null,
  };
}

// ---- bills and debts ----

/** Money still to pay on an open obligation, counting the installments after this one. */
export function remainingAgorot(o: Obligation): number {
  if (o.installmentTotal !== null && o.installmentNumber !== null) {
    return o.amountAgorot * (o.installmentTotal - o.installmentNumber + 1);
  }
  return o.amountAgorot;
}

/** Money already paid on an installment plan, counting the payments before this one. */
export function paidSoFarAgorot(o: Obligation): number {
  return o.installmentNumber === null ? 0 : o.amountAgorot * (o.installmentNumber - 1);
}

/** Share of an installment plan paid so far, 0 to 100. */
export function installmentPercent(o: Obligation): number {
  if (o.installmentTotal === null || o.installmentNumber === null) return 0;
  return Math.round(((o.installmentNumber - 1) / o.installmentTotal) * 100);
}

export interface DebtStats {
  bills: Obligation[];
  debts: Obligation[];
  owedToMe: Obligation[];
  billsAgorot: number;
  debtsAgorot: number;
  owedToMeAgorot: number;
  /** Money owed to me minus money I owe. */
  netAgorot: number;
}

export function debtStats(obligations: readonly Obligation[]): DebtStats {
  const open = obligations.filter(isOpen).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const bills = open.filter((o) => o.kind === "bill");
  const debts = open.filter((o) => o.kind === "i_owe");
  const owedToMe = open.filter((o) => o.kind === "owed_to_me");
  const billsAgorot = bills.reduce((sum, o) => sum + o.amountAgorot, 0);
  const debtsAgorot = debts.reduce((sum, o) => sum + remainingAgorot(o), 0);
  const owedToMeAgorot = owedToMe.reduce((sum, o) => sum + remainingAgorot(o), 0);
  return {
    bills,
    debts,
    owedToMe,
    billsAgorot,
    debtsAgorot,
    owedToMeAgorot,
    netAgorot: owedToMeAgorot - debtsAgorot,
  };
}

// ---- budgets and goals ----

export interface BudgetRow {
  category: Category;
  limitAgorot: number | null;
  spentAgorot: number;
  /** Percent of the limit spent, 0 or more (can pass 100). Null without a limit. */
  usedPercent: number | null;
}

export function budgetRows(
  categories: readonly Category[],
  budgets: readonly Budget[],
  summary: MonthSummary,
): BudgetRow[] {
  return categories.map((category) => {
    const limit = budgets.find((b) => b.category === category)?.limitAgorot ?? null;
    const spent = summary.byCategory.find((c) => c.category === category)?.agorot ?? 0;
    return {
      category,
      limitAgorot: limit,
      spentAgorot: spent,
      usedPercent: limit === null ? null : Math.round((spent / limit) * 100),
    };
  });
}

/** Whole months from today to the target date, at least 1. Null when there is no date or it has passed. */
export function monthsLeft(today: string, targetDate: string | null): number | null {
  if (targetDate === null) return null;
  const days = diffDays(targetDate, today);
  if (days <= 0) return null;
  return Math.max(1, Math.ceil(days / 30));
}

/** How much to put aside each month to reach the goal in time. Null when there is no future date. */
export function neededPerMonthAgorot(goal: Goal, today: string): number | null {
  const months = monthsLeft(today, goal.targetDate);
  if (months === null) return null;
  const missing = Math.max(0, goal.targetAgorot - goal.savedAgorot);
  return Math.ceil(missing / months);
}

export function goalPercent(goal: Goal): number {
  return Math.min(100, Math.round((goal.savedAgorot / goal.targetAgorot) * 100));
}

/** The day after `today`, for Snooze. */
export function tomorrow(today: string): string {
  return addDays(today, 1);
}

/** True for a real date string. */
export function isRealDate(text: string): boolean {
  return parseISODate(text) !== null;
}

export type Observation =
  | { kind: "lessThanLastMonth"; agorot: number }
  | { kind: "topCategory"; category: Category; percent: number }
  | null;

/**
 * One short rule-based remark for Home: spending so far versus the same days last month, or the biggest category.
 * "Other" and a tie for first place say nothing useful, so they give no category remark. The percent is of all
 * money out, paid bills included, like the category card on the same screen.
 */
export function observe(
  transactions: readonly Transaction[],
  obligations: readonly Obligation[],
  today: string,
): Observation {
  const key = monthKey(today);
  const dayOfMonth = Number(today.slice(8, 10));
  const prevKey = shiftMonth(key, -1);
  let current = 0;
  let previous = 0;
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const day = Number(t.date.slice(8, 10));
    if (monthKey(t.date) === key) current += t.amountAgorot;
    else if (monthKey(t.date) === prevKey && day <= dayOfMonth) previous += t.amountAgorot;
  }
  if (previous > 0 && current < previous) return { kind: "lessThanLastMonth", agorot: previous - current };
  const month = summarizeMonthKey(transactions, obligations, key);
  const [top, second] = month.byCategory;
  if (top && top.category !== "other" && top.agorot !== second?.agorot && month.spentAgorot > 0) {
    return { kind: "topCategory", category: top.category, percent: Math.round((top.agorot / month.spentAgorot) * 100) };
  }
  return null;
}
