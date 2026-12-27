import {
  FEATURES,
  GRACE_DAYS,
  type BillingPeriod,
  type Feature,
  type FeatureKey,
  type MembershipState,
  type PlanId,
} from "@money-memory/shared";

/** The columns of a Membership row that decide access, and what the answer shows about it. */
export interface MembershipRow {
  period: BillingPeriod;
  priceAgorot: number;
  provider: string;
  status: "active" | "past_due" | "expired" | "refunded";
  paidUntil: Date;
  cancelAtPeriodEnd: boolean;
}

export interface Access {
  plan: Extract<PlanId, "free" | "pro">;
  state: MembershipState;
  /** Paid date of the row that decided; null without a row. */
  paidUntil: Date | null;
  /** Until when this row gives Pro: paidUntil when active or ending, plus the grace days in grace, null without access. */
  accessUntil: Date | null;
  /** Features that exist today and that the person may use. */
  includes: FeatureKey[];
  /** The row that decided. */
  membership: MembershipRow | null;
}

const GRACE_MS = GRACE_DAYS * 24 * 60 * 60 * 1000;

function judge(row: MembershipRow, now: number): { state: MembershipState; accessUntil: Date | null } {
  const paid = row.paidUntil.getTime();
  if (row.status === "refunded") return { state: "refunded", accessUntil: null };
  if (row.status === "expired") return { state: "ended", accessUntil: null };
  // A cancelled plan runs to its paid date, with no grace.
  if (row.cancelAtPeriodEnd) {
    return now < paid ? { state: "ending", accessUntil: row.paidUntil } : { state: "ended", accessUntil: null };
  }
  if (row.status === "active" && now < paid) return { state: "active", accessUntil: row.paidUntil };
  // The charge failed, or the provider's notice is late.
  if (now < paid + GRACE_MS) return { state: "grace", accessUntil: new Date(paid + GRACE_MS) };
  return { state: "ended", accessUntil: null };
}

/** How far a row that gives access can reach: a renewing one has the grace days after its paid date. */
function reach(row: MembershipRow): number {
  return row.paidUntil.getTime() + (row.cancelAtPeriodEnd ? 0 : GRACE_MS);
}

function featuresFor(plan: "free" | "pro", salesOpen: boolean, features: readonly Feature[]): FeatureKey[] {
  // Sales closed: every existing feature for everyone, so switching sales off never locks anybody.
  return features.filter((f) => f.planned !== true && (!salesOpen || f[plan] !== "no")).map((f) => f.key);
}

/**
 * Who may use what. No database and no clock inside.
 * Rows of a provider that is not registered in code give nothing and are not looked at.
 */
export function accessOf({
  salesOpen,
  memberships,
  providerIds,
  now,
  features = FEATURES,
}: {
  salesOpen: boolean;
  memberships: readonly MembershipRow[];
  providerIds: readonly string[];
  now: Date;
  features?: readonly Feature[];
}): Access {
  const judged = memberships
    .filter((row) => providerIds.includes(row.provider))
    .map((row) => ({ row, ...judge(row, now.getTime()) }));
  const giving = judged.filter((j) => j.accessUntil !== null).sort((a, b) => reach(b.row) - reach(a.row));
  const newest = [...judged].sort((a, b) => b.row.paidUntil.getTime() - a.row.paidUntil.getTime());
  const chosen = giving[0] ?? newest[0];
  const plan = chosen && chosen.accessUntil !== null ? "pro" : "free";
  return {
    plan,
    state: chosen?.state ?? "none",
    paidUntil: chosen?.row.paidUntil ?? null,
    accessUntil: chosen?.accessUntil ?? null,
    includes: featuresFor(plan, salesOpen, features),
    membership: chosen?.row ?? null,
  };
}
