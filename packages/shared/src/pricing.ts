/** The only list of prices and plan contents, for the website and the server. All money is whole agorot, VAT included. */

export type PlanId = "free" | "pro" | "business";
export type BillingPeriod = "monthly" | "yearly";

export const PRO_PRICES: Readonly<Record<BillingPeriod, number>> = { monthly: 2490, yearly: 19900 };

/** Days that access goes on after the paid date when the next charge failed or its notice is late. */
export const GRACE_DAYS = 7;

export type FeatureLevel = "yes" | "no" | "basic" | "full" | "few" | "more";

export type FeatureKey =
  | "track"
  | "bills"
  | "limits"
  | "answers"
  | "data"
  | "debts"
  | "goals"
  | "forecast"
  | "reports"
  | "reminders"
  | "ai"
  | "team";

export interface Feature {
  key: FeatureKey;
  free: FeatureLevel;
  pro: FeatureLevel;
  business: FeatureLevel;
  /** Not in the app yet. */
  planned?: boolean;
  /** The exact limit or plan is not decided. Sales cannot open while one feature is like this. */
  undecided?: boolean;
}

const feature = (
  key: FeatureKey,
  free: FeatureLevel,
  pro: FeatureLevel,
  business: FeatureLevel,
  flags: { planned?: boolean; undecided?: boolean } = {},
): Feature => ({ key, free, pro, business, ...flags });

export const FEATURES: readonly Feature[] = [
  feature("track", "yes", "yes", "yes"),
  feature("bills", "yes", "yes", "yes"),
  feature("limits", "yes", "yes", "yes"),
  feature("answers", "yes", "yes", "yes"),
  feature("data", "yes", "yes", "yes"),
  feature("debts", "basic", "full", "full", { undecided: true }),
  feature("goals", "basic", "full", "full", { undecided: true }),
  feature("forecast", "no", "yes", "yes", { undecided: true }),
  feature("reports", "no", "yes", "yes", { planned: true }),
  feature("reminders", "no", "yes", "yes", { planned: true }),
  feature("ai", "few", "more", "more", { planned: true, undecided: true }),
  feature("team", "no", "no", "yes", { planned: true }),
];

/**
 * Where a person's paid plan stands:
 * none (never paid), active, ending (cancelled, paid date not reached), grace (charge failed or late), ended, refunded.
 */
export type MembershipState = "none" | "active" | "ending" | "grace" | "ended" | "refunded";

/** Answer of GET /v1/membership. Timestamps are ISO strings. */
export interface MembershipDto {
  salesOpen: boolean;
  plan: PlanId;
  state: MembershipState;
  period: BillingPeriod | null;
  priceAgorot: number | null;
  paidUntil: string | null;
  accessUntil: string | null;
  renews: boolean;
  /** Features that exist today and that this person may use. */
  includes: FeatureKey[];
}

/** One line of GET /v1/membership/payments. */
export interface PaymentDto {
  id: string;
  kind: "payment" | "refund";
  amountAgorot: number;
  at: string;
}
