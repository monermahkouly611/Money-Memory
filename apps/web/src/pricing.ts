/** The only place with prices and plan contents. All money is whole agorot. */
export type Cell = "yes" | "no" | "basic" | "full" | "few" | "more";

export interface Row {
  /** The row's text is `pricing.row.<key>` in src/i18n. */
  key: string;
  free: Cell;
  pro: Cell;
  business: Cell;
  /** Not in the app yet. */
  planned?: boolean;
  /** The exact limit or plan is not decided. Sales cannot open while one row is like this. */
  undecided?: boolean;
}

export interface Pricing {
  monthlyAgorot: number;
  yearlyAgorot: number;
  /** The example on the Home page: one small subscription, per month. */
  subscriptionExampleAgorot: number;
  rows: readonly Row[];
}

const row = (key: string, free: Cell, pro: Cell, business: Cell, flags: { planned?: boolean; undecided?: boolean } = {}): Row => ({
  key,
  free,
  pro,
  business,
  ...flags,
});

export const PRICING: Pricing = {
  monthlyAgorot: 2490,
  yearlyAgorot: 19900,
  subscriptionExampleAgorot: 3990,
  rows: [
    row("track", "yes", "yes", "yes"),
    row("bills", "yes", "yes", "yes"),
    row("limits", "yes", "yes", "yes"),
    row("answers", "yes", "yes", "yes"),
    row("data", "yes", "yes", "yes"),
    row("debts", "basic", "full", "full", { undecided: true }),
    row("goals", "basic", "full", "full", { undecided: true }),
    row("forecast", "no", "yes", "yes", { undecided: true }),
    row("reports", "no", "yes", "yes", { planned: true }),
    row("reminders", "no", "yes", "yes", { planned: true }),
    row("ai", "few", "more", "more", { planned: true, undecided: true }),
    row("team", "no", "no", "yes", { planned: true }),
  ],
};

export function derived(pricing: Pricing): { perMonthAgorot: number; savedAgorot: number; subscriptionYearAgorot: number } {
  return {
    perMonthAgorot: Math.round(pricing.yearlyAgorot / 12),
    savedAgorot: pricing.monthlyAgorot * 12 - pricing.yearlyAgorot,
    subscriptionYearAgorot: pricing.subscriptionExampleAgorot * 12,
  };
}

export function undecidedRows(pricing: Pricing): string[] {
  return pricing.rows.filter((r) => r.undecided === true).map((r) => r.key);
}

/** ₪24.90, ₪199, ₪12,400: the same as the app prints it. */
export function formatIls(agorot: number): string {
  const whole = String(Math.floor(agorot / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const cents = agorot % 100;
  return `₪${whole}${cents === 0 ? "" : `.${String(cents).padStart(2, "0")}`}`;
}
