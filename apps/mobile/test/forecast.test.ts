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

  const days = (f: ReturnType<typeof forecastMonth>) => f.points.map((p) => p.due.map((d) => d.date));

  it("puts each week of a weekly bill on its own day", () => {
    const f = forecastMonth([salary], [bill({ dueDate: "2026-12-03", repeat: "weekly" })], "2026-12-01");
    expect(640_000 - f.freeAgorot).toBe(50_000);
    const withDue = f.points.filter((p) => p.due.length > 0);
    expect(withDue.map((p) => [p.date, p.due.map((d) => d.date)])).toEqual(
      ["2026-12-03", "2026-12-10", "2026-12-17", "2026-12-24", "2026-12-31"].map((d) => [d, [d]]),
    );
    expect(f.endAgorot).toBe(590_000);
  });

  it("puts every missed payment on today, later ones on their day, and none after the month", () => {
    const weekly = bill({ dueDate: "2026-12-09", repeat: "weekly" }); // 9, 16, 23, 30
    const f = forecastMonth([salary], [weekly, bill({ dueDate: "2027-01-01", repeat: "weekly" })], TODAY);
    expect(days(f)[0]).toEqual(["2026-12-09", "2026-12-16", "2026-12-23"]);
    expect(days(f)[7]).toEqual(["2026-12-30"]);
    expect(f.points.flatMap((p) => p.due)).toHaveLength(4);
    expect(f.freeAgorot).toBe(600_000);
    expect(f.points.at(-1)?.leftAgorot).toBe(600_000);
  });

  it("lists yearly and one-time items once each", () => {
    const f = forecastMonth([salary], [bill({ repeat: "yearly", dueDate: "2026-12-28" }), bill({ dueDate: "2026-12-29" })], TODAY);
    expect(f.points.flatMap((p) => p.due.map((d) => d.date))).toEqual(["2026-12-28", "2026-12-29"]);
  });

  it("changes canAfford from yes to no because of weekly bills", () => {
    const price = 610_000;
    const once = forecastMonth([salary], [bill({ dueDate: "2026-12-03" })], "2026-12-01");
    const weekly = forecastMonth([salary], [bill({ dueDate: "2026-12-03", repeat: "weekly" })], "2026-12-01");
    expect(canAfford(once, price).verdict).toBe("yes");
    expect(canAfford(weekly, price).verdict).toBe("no");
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
