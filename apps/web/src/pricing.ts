/**
 * What the website shows about prices and plans. The numbers and the plan contents come from
 * packages/shared/src/pricing.ts, which the server uses too. All money is whole agorot.
 */
import { FEATURES, PRO_PRICES, type Feature, type FeatureLevel } from "@money-memory/shared";

export type Cell = FeatureLevel;

/** The row's text is `pricing.row.<key>` in src/i18n. */
export type Row = Omit<Feature, "key"> & { key: string };

export interface Pricing {
  monthlyAgorot: number;
  yearlyAgorot: number;
  /** The example on the Home page: one small subscription, per month. */
  subscriptionExampleAgorot: number;
  rows: readonly Row[];
}

export const PRICING: Pricing = {
  monthlyAgorot: PRO_PRICES.monthly,
  yearlyAgorot: PRO_PRICES.yearly,
  subscriptionExampleAgorot: 3990,
  rows: FEATURES,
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
