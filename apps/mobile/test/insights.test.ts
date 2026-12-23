import { describe, expect, it } from "vitest";
import { findInsights } from "../src/lib/insights";
import { bill, tx } from "./factories";

const TODAY = "2026-12-23";
const kinds = (...args: Parameters<typeof findInsights>) => findInsights(...args).map((x) => x.kind);

describe("insights", () => {
  it("finds a subscription price increase, not a decrease", () => {
    const old = bill({ kind: "subscription", repeat: "monthly", amountAgorot: 4_990, paidAt: "2026-12-04T08:00:00Z", dueDate: "2026-12-04" });
    const next = bill({ kind: "subscription", repeat: "monthly", amountAgorot: 5_490, previousId: old.id, dueDate: "2027-01-04" });
    expect(findInsights([], [old, next], TODAY)).toMatchObject([{ kind: "priceUp", fromAgorot: 4_990, toAgorot: 5_490 }]);
    expect(kinds([], [old, { ...next, amountAgorot: 4_000 }], TODAY)).toEqual([]);
  });

  it("finds the same subscription listed twice, whatever the letter case", () => {
    const sub = { kind: "subscription", repeat: "monthly", amountAgorot: 1_000 } as const;
    expect(findInsights([], [bill({ ...sub, name: "Music " }), bill({ ...sub, name: "MUSIC" })], TODAY)).toMatchObject([
      { kind: "duplicateSub", yearlyAgorot: 12_000 },
    ]);
  });

  it("asks about the same purchase twice on one day, once, and only recently", () => {
    const same = { name: "Cafe", amountAgorot: 1_800, date: "2026-12-22" };
    expect(kinds([tx(same), tx(same), tx(same)], [], TODAY)).toEqual(["chargedTwice"]);
    expect(kinds([tx(same), tx({ ...same, date: "2026-12-21" })], [], TODAY)).toEqual([]);
    expect(kinds([tx({ ...same, date: "2026-11-01" }), tx({ ...same, date: "2026-11-01" })], [], TODAY)).toEqual([]);
  });

  it("suggests a bill after three months in a row, unless it is already one", () => {
    const gym = ["2026-10-05", "2026-11-05", "2026-12-05"].map((date) => tx({ name: "Gym", amountAgorot: 21_900, date }));
    expect(findInsights(gym, [], TODAY)).toMatchObject([{ kind: "looksMonthly", lastDate: "2026-12-05" }]);
    expect(kinds(gym, [bill({ name: "gym" })], TODAY)).toEqual([]);
    expect(kinds(gym.slice(1), [], TODAY)).toEqual([]);
    // Groceries many times a month are not a bill.
    expect(kinds([...gym, tx({ name: "Gym", amountAgorot: 21_900, date: "2026-11-20" })], [], TODAY)).toEqual([]);
    expect(kinds(gym, [], "2027-02-10")).toEqual([]);
  });
});
