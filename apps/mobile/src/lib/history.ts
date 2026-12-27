import { monthKey } from "./dates";
import { priceIncrease } from "./insights";
import { isOpen, shiftMonth } from "./summary";
import { CATEGORIES, type Budget, type Category, type Obligation, type Transaction } from "./types";

/*
 * Sums of everyday spending by month. Only expenses the person entered: paid bills have no category, and entries
 * dated in the future are ignored.
 */

/** The first month of entries counts as full only when the entries start by this day. */
const FIRST_MONTH_LAST_START_DAY = 3;
/** Months averaged at most, and at least for a comparison. */
const AVERAGE_MONTHS = 3;
export const MONTHS_NEEDED = 2;
/** "Rising" means at least 10% and at least ₪50 more than the average. */
const RISE_MIN_AGOROT = 5_000;
const LINES = 3;
const LIMIT_STEP_AGOROT = 5_000;

function pastExpenses(transactions: readonly Transaction[], today: string): Transaction[] {
  return transactions.filter((t) => t.type === "expense" && t.date <= today);
}

/** Months before the current one with at least one expense, oldest first. Months without expenses are skipped. */
export function fullMonths(transactions: readonly Transaction[], today: string): string[] {
  const expenses = pastExpenses(transactions, today);
  const first = expenses.reduce<string | null>((min, t) => (min === null || t.date < min ? t.date : min), null);
  if (first === null) return [];
  const months = new Set(expenses.map((t) => monthKey(t.date)));
  if (Number(first.slice(8, 10)) > FIRST_MONTH_LAST_START_DAY) months.delete(monthKey(first));
  return [...months].filter((key) => key < monthKey(today)).sort();
}

function monthTotal(expenses: readonly Transaction[], key: string, category: Category): number {
  return expenses
    .filter((t) => t.category === category && monthKey(t.date) === key)
    .reduce((sum, t) => sum + t.amountAgorot, 0);
}

/** Average per month in whole agorot. A month without spending in the category counts as 0. */
function average(expenses: readonly Transaction[], months: readonly string[], category: Category): number {
  return Math.round(months.reduce((sum, key) => sum + monthTotal(expenses, key, category), 0) / months.length);
}

export interface RisingLine {
  category: Category;
  nowAgorot: number;
  usualAgorot: number;
}

function risen(expenses: readonly Transaction[], key: string, months: readonly string[]): RisingLine[] {
  return CATEGORIES.map((category) => ({
    category,
    nowAgorot: monthTotal(expenses, key, category),
    usualAgorot: average(expenses, months, category),
  }))
    .filter((x) => x.nowAgorot * 10 >= x.usualAgorot * 11 && x.nowAgorot - x.usualAgorot >= RISE_MIN_AGOROT)
    .sort((a, b) => b.nowAgorot - b.usualAgorot - (a.nowAgorot - a.usualAgorot))
    .slice(0, LINES);
}

export interface PriceRise {
  id: string;
  name: string;
  fromAgorot: number;
  toAgorot: number;
}

export interface Rising {
  /** Full months there are. */
  have: number;
  /** False when neither month comparison can be made. */
  compared: boolean;
  /** Last calendar month against the average of the full months before it. */
  lastMonth: { month: string; months: number; lines: RisingLine[] } | null;
  /** Categories already above a usual month, so far this month. */
  thisMonth: RisingLine[];
  /** Every open repeating payment whose price went up, without money owed to me. */
  payments: PriceRise[];
}

export function risingExpenses(
  transactions: readonly Transaction[],
  obligations: readonly Obligation[],
  today: string,
): Rising {
  const expenses = pastExpenses(transactions, today);
  const full = fullMonths(transactions, today);
  const previous = shiftMonth(monthKey(today), -1);
  const before = full.filter((key) => key < previous).slice(-AVERAGE_MONTHS);
  const lastMonth =
    full.includes(previous) && before.length >= MONTHS_NEEDED
      ? { month: previous, months: before.length, lines: risen(expenses, previous, before) }
      : null;
  const recent = full.slice(-AVERAGE_MONTHS);
  const thisMonth = recent.length >= MONTHS_NEEDED ? risen(expenses, monthKey(today), recent) : [];

  const payments: PriceRise[] = [];
  for (const o of obligations) {
    if (!isOpen(o) || o.kind === "owed_to_me") continue;
    const up = priceIncrease(o, obligations);
    if (up) payments.push({ id: o.id, name: o.name, ...up });
  }
  payments.sort((a, b) => b.toAgorot - b.fromAgorot - (a.toAgorot - a.fromAgorot));

  return { have: full.length, compared: recent.length >= MONTHS_NEEDED, lastMonth, thisMonth, payments };
}

export interface LimitSuggestions {
  /** Full months there are. */
  have: number;
  /** Months averaged, or 0 when there is too little history. */
  months: number;
  /** Categories with spending and no limit yet. */
  rows: { category: Category; agorot: number }[];
}

/** The average of the last full months, rounded up to ₪50. */
export function suggestLimits(
  transactions: readonly Transaction[],
  budgets: readonly Budget[],
  today: string,
): LimitSuggestions {
  const expenses = pastExpenses(transactions, today);
  const full = fullMonths(transactions, today);
  const recent = full.slice(-AVERAGE_MONTHS);
  if (recent.length < MONTHS_NEEDED) return { have: full.length, months: 0, rows: [] };
  const rows = CATEGORIES.filter((category) => !budgets.some((b) => b.category === category))
    .map((category) => ({
      category,
      agorot: Math.ceil(average(expenses, recent, category) / LIMIT_STEP_AGOROT) * LIMIT_STEP_AGOROT,
    }))
    .filter((row) => row.agorot > 0)
    .sort((a, b) => b.agorot - a.agorot);
  return { have: full.length, months: recent.length, rows };
}
