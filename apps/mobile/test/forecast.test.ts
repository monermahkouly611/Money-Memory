import { describe, expect, it } from "vitest";
import { addDays } from "../src/lib/dates";
import { canAfford, forecastMonth, usualSpending } from "../src/lib/forecast";
import { bill, tx } from "./factories";

const TODAY = "2026-12-23"; // 9 days left, counting today
const salary = tx({ type: "income", category: "other", amountAgorot: 640_000, date: "2026-12-01" });

describe("forecast", () => {
  it("takes every open bill of the month off the money left", () => {
    const f = forecastMonth([salary], [
      bill({ amountAgorot: 320_000, dueDate: "2026-12-28" }),
      bill({ amountAgorot: 42_000, dueDate: "2026-12-20" }), // late
      bill({ amountAgorot: 99_900, dueDate: "2027-01-02" }), // next month
      bill({ kind: "owed_to_me", amountAgorot: 50_000 }), // not counted until received
    ], TODAY);
    expect(f.freeAgorot).toBe(278_000);
    expect(f.daysLeft).toBe(9);
    expect(f.perDayAgorot).toBe(30_888);
    expect(f.points).toHaveLength(9);
    expect(f.points[0]?.leftAgorot).toBe(598_000);
    expect(f.points[5]).toMatchObject({ date: "2026-12-28", leftAgorot: 278_000 });
    expect(f.endAgorot).toBe(278_000);
    expect(f.usualPerDayAgorot).toBeNull();
  });

  it("adds usual spending only after 30 days of history", () => {
    const daily = (days: number) => Array.from({ length: days }, (_, i) => tx({ amountAgorot: 1_000, date: addDays(TODAY, -(i + 1)) }));
    expect(usualSpending(daily(10), TODAY)).toEqual({ perDayAgorot: null, daysMissing: 20 });
    expect(usualSpending(daily(40), TODAY)).toEqual({ perDayAgorot: 1_000, daysMissing: 0 });
    expect(usualSpending([], TODAY)).toEqual({ perDayAgorot: null, daysMissing: 30 });
    const f = forecastMonth([salary, ...daily(40)], [], TODAY);
    // 640,000 minus 22 days this month, minus 8 more usual days.
    expect(f.freeAgorot).toBe(618_000);
    expect(f.endAgorot).toBe(610_000);
  });

  it("says when income is missing and never suggests a negative daily amount", () => {
    const f = forecastMonth([], [bill()], TODAY);
    expect(f.incomeMissing).toBe(true);
    expect(f.perDayAgorot).toBe(0);
  });

  it("works on the last day of the month", () => {
    const f = forecastMonth([tx({ type: "income", amountAgorot: 1_000, date: "2026-12-31" })], [], "2026-12-31");
    expect(f).toMatchObject({ daysLeft: 1, perDayAgorot: 1_000 });
  });

  it("answers yes, tight or no", () => {
    const base = { ...forecastMonth([salary], [], TODAY), freeAgorot: 100_000, endAgorot: 60_000, usualPerDayAgorot: 5_000 };
    expect(canAfford(base, 60_000)).toEqual({ verdict: "yes", leftAgorot: 0, usesHistory: true });
    expect(canAfford(base, 80_000).verdict).toBe("tight");
    expect(canAfford(base, 100_001).verdict).toBe("no");
  });
});
