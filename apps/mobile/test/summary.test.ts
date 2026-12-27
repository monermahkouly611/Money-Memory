import { describe, expect, it } from "vitest";
import { addDays, israelDate, nextDueDate } from "../src/lib/dates";
import { cashFlow, observe, paymentsThisMonth, summarizeMonth } from "../src/lib/summary";
import type { Obligation } from "../src/lib/types";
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

describe("money reserved until the end of the month", () => {
  const flow = (list: Obligation[], today: string) => cashFlow(summarizeMonth([income], list, today), list, today);
  const reserved = (list: Obligation[], today: string) => flow(list, today).reservedAgorot;
  const days = (list: Obligation[], today: string) => paymentsThisMonth(list, today).map((p) => p.date);

  it.each([
    ["2026-12-01", 50_000],
    ["2026-12-15", 50_000], // 3 and 10 are missed, 17, 24 and 31 are ahead
    ["2026-12-31", 50_000],
  ])("counts every week of a weekly bill that was never marked paid, today %s", (today, agorot) => {
    expect(reserved([bill({ dueDate: "2026-12-03", repeat: "weekly" })], today)).toBe(agorot);
  });

  it("counts each missed week of a weekly bill that is 10 days late", () => {
    const weekly = bill({ dueDate: "2026-12-13", repeat: "weekly" });
    expect(days([weekly], "2026-12-23")).toEqual(["2026-12-13", "2026-12-20", "2026-12-27"]);
    expect(reserved([weekly], "2026-12-23")).toBe(30_000);
  });

  it("counts a monthly item that is late from last month twice: the late one and this month's", () => {
    const rent = bill({ dueDate: "2026-11-05", repeat: "monthly" });
    expect(days([rent], "2026-12-23")).toEqual(["2026-11-05", "2026-12-05"]);
    expect(reserved([rent], "2026-12-23")).toBe(20_000);
  });

  it("goes from the 31st to the 30th in a shorter month", () => {
    const rent = bill({ dueDate: "2026-10-31", repeat: "monthly" });
    expect(days([rent], "2026-11-15")).toEqual(["2026-10-31", "2026-11-30"]);
  });

  it("keeps the 31st of a series after February", () => {
    const first = bill({ id: "jan", dueDate: "2027-01-31", repeat: "monthly", paidAt: "2027-01-31T10:00:00Z" });
    const open = bill({ dueDate: "2027-02-28", repeat: "monthly", previousId: "jan" });
    expect(days([first, open], "2027-03-15")).toEqual(["2027-02-28", "2027-03-31"]);
    expect(reserved([first, open], "2027-03-15")).toBe(20_000);
  });

  it("stops installments at the last payment, also in the middle of a month", () => {
    const loan = bill({ kind: "i_owe", dueDate: "2026-12-04", repeat: "weekly", installmentNumber: 3, installmentTotal: 4 });
    expect(days([loan], "2026-12-01")).toEqual(["2026-12-04", "2026-12-11"]);
  });

  it("counts one-time and yearly items once, and leaves out money owed to me, paid and cancelled", () => {
    const list = [
      bill({ amountAgorot: 1_000, dueDate: "2026-12-05" }),
      bill({ amountAgorot: 2_000, dueDate: "2026-12-08", repeat: "yearly" }),
      bill({ amountAgorot: 4_000, kind: "owed_to_me", repeat: "weekly", dueDate: "2026-12-01" }),
      bill({ amountAgorot: 8_000, repeat: "weekly", dueDate: "2026-12-01", cancelledAt: "2026-11-30T10:00:00Z" }),
      bill({ amountAgorot: 16_000, dueDate: "2026-12-01", paidAt: "2026-11-30T10:00:00Z" }),
    ];
    expect(reserved(list, "2026-12-23")).toBe(3_000);
  });

  it("adds up a mixed list payment by payment", () => {
    const list = [
      bill({ amountAgorot: 1_000, dueDate: "2026-12-13", repeat: "weekly" }), // 13, 20, 27
      bill({ amountAgorot: 20_000, dueDate: "2026-11-05", repeat: "monthly" }), // late one and 5 December
      bill({ amountAgorot: 300, dueDate: "2026-12-29" }),
    ];
    expect(reserved(list, "2026-12-23")).toBe(43_300);
    expect(flow(list, "2026-12-23").freeAgorot).toBe(1_000_000 - 43_300);
  });

  it.each([
    ["weekly", "weekly", "2026-12-10", addDays("2026-12-10", 7)],
    ["monthly", "monthly", "2026-11-05", nextDueDate(5, "2026-11-05", "monthly")],
  ] as const)("Mark paid changes nothing for a late %s item", (_name, repeat, dueDate, nextDate) => {
    const old = bill({ dueDate, repeat });
    const before = flow([old], "2026-12-23").freeAgorot;
    const after = [
      { ...old, paidAt: "2026-12-23T10:00:00.000Z" },
      bill({ dueDate: nextDate, repeat, previousId: old.id }),
    ];
    expect(flow(after, "2026-12-23").freeAgorot).toBe(before);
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
