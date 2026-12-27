import { describe, expect, it } from "vitest";
import { israelDate, nextDueDate } from "../src/lib/dates";
import { cashFlow, observe, summarizeMonth } from "../src/lib/summary";
import { bill, tx } from "./factories";

const TODAY = "2026-12-23";
const income = tx({ type: "income", amountAgorot: 1_000_000, date: "2026-12-01", category: "other" });

describe("month totals", () => {
  it("paying a bill does not change the money left", () => {
    const open = bill({ amountAgorot: 34_200 });
    const paid = { ...open, paidAt: "2026-12-23T10:00:00.000Z" };
    const free = (o: typeof open) => cashFlow(summarizeMonth([income], [o], TODAY), [o], TODAY).freeAgorot;
    expect(free(open)).toBe(965_800);
    expect(free(paid)).toBe(965_800);
  });

  it("counts paid bills as money out and debts paid back to me as money in", () => {
    const at = "2026-12-05T08:00:00.000Z";
    const month = summarizeMonth(
      [income, tx({ amountAgorot: 5_000 })],
      [bill({ amountAgorot: 2_000, paidAt: at }), bill({ kind: "owed_to_me", amountAgorot: 700, paidAt: at }), bill()],
      TODAY,
    );
    expect(month).toMatchObject({ spentAgorot: 7_000, billsPaidAgorot: 2_000, incomeAgorot: 1_000_700 });
  });

  it("uses the Israeli day, so a payment just after midnight belongs to the new month", () => {
    // 22:30 UTC on 30 November is 00:30 on 1 December in Israel.
    const paid = bill({ paidAt: "2026-11-30T22:30:00.000Z" });
    expect(summarizeMonth([], [paid], TODAY).billsPaidAgorot).toBe(10_000);
    expect(summarizeMonth([], [paid], "2026-11-15").billsPaidAgorot).toBe(0);
  });
});

describe("the remark on Home", () => {
  it("says nothing about a category when the biggest is Other", () => {
    expect(observe([tx({ category: "other", amountAgorot: 9_000 }), tx({ amountAgorot: 1_000 })], [], TODAY)).toBeNull();
  });

  it("says nothing when two categories are equal", () => {
    expect(observe([tx({ category: "fun" }), tx({ category: "groceries" })], [], TODAY)).toBeNull();
  });

  it("counts paid bills in the percent", () => {
    const paid = bill({ amountAgorot: 15_000, paidAt: "2026-12-05T08:00:00.000Z" });
    expect(observe([tx({ amountAgorot: 5_000 })], [paid], TODAY)).toEqual({ kind: "topCategory", category: "groceries", percent: 25 });
  });
});

describe("dates", () => {
  it("knows the Israeli day in winter and summer time", () => {
    expect(israelDate(new Date("2026-12-23T21:59:00Z"))).toBe("2026-12-23");
    expect(israelDate(new Date("2026-12-23T22:00:00Z"))).toBe("2026-12-24");
    expect(israelDate(new Date("2026-07-01T21:00:00Z"))).toBe("2026-07-02");
  });
  it("a bill on the 31st returns to the 31st after a short month", () => {
    expect(nextDueDate(31, "2027-01-31", "monthly")).toBe("2027-02-28");
    expect(nextDueDate(31, "2027-02-28", "monthly")).toBe("2027-03-31");
  });
});
