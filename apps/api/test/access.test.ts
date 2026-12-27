import type { Feature } from "@money-memory/shared";
import { describe, expect, it } from "vitest";
import { accessOf, type MembershipRow } from "../src/billing/access.js";

const PAID = new Date("2027-03-01T12:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;
const at = (ms: number) => new Date(PAID.getTime() + ms);
const GRACE_END = at(7 * DAY);
const ALL = ["track", "bills", "limits", "answers", "data", "debts", "goals", "forecast"];
const FREE = ["track", "bills", "limits", "answers", "data", "debts", "goals", "forecast"];

const row = (over: Partial<MembershipRow> = {}): MembershipRow => ({
  period: "monthly",
  priceAgorot: 2490,
  provider: "test",
  status: "active",
  paidUntil: PAID,
  cancelAtPeriodEnd: false,
  ...over,
});
const of = (memberships: MembershipRow[], now: Date, salesOpen = true) =>
  accessOf({ salesOpen, memberships, providerIds: ["test"], now });
const summary = (memberships: MembershipRow[], now: Date) => {
  const { plan, state, accessUntil } = of(memberships, now);
  return { plan, state, accessUntil };
};

describe("accessOf", () => {
  const before = at(-1000);
  const after = at(1000);
  const pro = (state: string, accessUntil: Date) => ({ plan: "pro", state, accessUntil });
  const free = (state: string) => ({ plan: "free", state, accessUntil: null });

  it("gives nothing without a row", () => {
    const access = of([], PAID);
    expect(access).toEqual({ plan: "free", state: "none", paidUntil: null, accessUntil: null, includes: FREE, membership: null });
  });

  it("ends a refunded or expired row at once", () => {
    for (const now of [before, PAID, after]) {
      expect(summary([row({ status: "refunded" })], now)).toEqual(free("refunded"));
      expect(summary([row({ status: "refunded", cancelAtPeriodEnd: true })], now)).toEqual(free("refunded"));
      expect(summary([row({ status: "expired" })], now)).toEqual(free("ended"));
    }
  });

  it("keeps a cancelled plan to the paid date, with no grace", () => {
    for (const status of ["active", "past_due"] as const) {
      const cancelled = [row({ status, cancelAtPeriodEnd: true })];
      expect(summary(cancelled, before)).toEqual(pro("ending", PAID));
      expect(summary(cancelled, PAID)).toEqual(free("ended"));
      expect(summary(cancelled, after)).toEqual(free("ended"));
    }
  });

  it("is active before the paid date, then in grace for 7 days, then ended", () => {
    expect(summary([row()], before)).toEqual(pro("active", PAID));
    expect(summary([row()], PAID)).toEqual(pro("grace", GRACE_END));
    expect(summary([row()], after)).toEqual(pro("grace", GRACE_END));
    expect(summary([row()], at(7 * DAY - 1000))).toEqual(pro("grace", GRACE_END));
    expect(summary([row()], GRACE_END)).toEqual(free("ended"));
    expect(summary([row()], at(7 * DAY + 1000))).toEqual(free("ended"));
  });

  it("puts a failed charge in grace also before the paid date", () => {
    const late = [row({ status: "past_due" })];
    for (const now of [before, PAID, after, at(7 * DAY - 1000)]) expect(summary(late, now)).toEqual(pro("grace", GRACE_END));
    expect(summary(late, GRACE_END)).toEqual(free("ended"));
    expect(summary(late, at(7 * DAY + 1000))).toEqual(free("ended"));
  });

  it("includes only features that exist, by plan, when sales are open", () => {
    expect(of([row()], before).includes).toEqual(ALL);
    expect(of([row()], GRACE_END).includes).toEqual(FREE);
  });

  it("keeps a Pro-only feature that exists from Free only while sales are open", () => {
    const features: Feature[] = [
      { key: "track", free: "yes", pro: "yes", business: "yes" },
      { key: "reports", free: "no", pro: "yes", business: "yes" },
    ];
    const includes = (memberships: MembershipRow[], salesOpen: boolean) =>
      accessOf({ salesOpen, memberships, providerIds: ["test"], now: before, features }).includes;
    expect(includes([], true)).toEqual(["track"]);
    expect(includes([row()], true)).toEqual(["track", "reports"]);
    expect(includes([], false)).toEqual(["track", "reports"]);
    expect(includes([row()], false)).toEqual(["track", "reports"]);
  });

  it("includes every existing feature for everyone while sales are closed", () => {
    for (const status of ["active", "past_due", "expired", "refunded"] as const) {
      for (const cancelAtPeriodEnd of [false, true]) {
        for (const now of [before, at(30 * DAY)]) {
          expect(of([row({ status, cancelAtPeriodEnd })], now, false).includes).toEqual(ALL);
        }
      }
    }
    expect(of([], PAID, false).includes).toEqual(ALL);
  });

  it("takes the row that gives access longest, counting the grace days of a renewing one", () => {
    const cancelled = row({ paidUntil: at(3 * DAY), cancelAtPeriodEnd: true, period: "yearly" });
    const renewing = row();
    // Renewing reaches day 7, the cancelled one only day 3.
    for (const rows of [[cancelled, renewing], [renewing, cancelled]]) {
      expect(of(rows, before).membership).toBe(renewing);
      expect(of(rows, before).state).toBe("active");
    }
    const longer = row({ paidUntil: at(10 * DAY), cancelAtPeriodEnd: true });
    expect(of([renewing, longer], before).membership).toBe(longer);
    // A row without access never wins over one with access, however late its date.
    const refunded = row({ status: "refunded", paidUntil: at(300 * DAY) });
    expect(of([refunded, renewing], before).state).toBe("active");
  });

  it("takes the newest paid date when no row gives access", () => {
    const old = row({ status: "expired", paidUntil: at(-100 * DAY) });
    const newer = row({ status: "refunded" });
    for (const rows of [[old, newer], [newer, old]]) {
      expect(of(rows, at(30 * DAY)).state).toBe("refunded");
      expect(of(rows, at(30 * DAY)).paidUntil).toEqual(PAID);
    }
  });

  it("ignores rows of a provider that is not registered", () => {
    const foreign = row({ provider: "handmade", paidUntil: at(300 * DAY) });
    expect(of([foreign], before)).toMatchObject({ plan: "free", state: "none", membership: null });
    expect(accessOf({ salesOpen: true, memberships: [row()], providerIds: [], now: before }).state).toBe("none");
    expect(of([foreign, row()], before).paidUntil).toEqual(PAID);
  });
});
