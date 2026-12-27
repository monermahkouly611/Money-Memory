import { describe, expect, it } from "vitest";
import { fullMonths, risingExpenses, suggestLimits } from "../src/lib/history";
import type { Budget } from "../src/lib/types";
import { bill, tx } from "./factories";

const today = "2026-12-20";
const spend = (date: string, amountAgorot: number, category: "groceries" | "fun" | "transport" = "groceries") =>
  tx({ date, amountAgorot, category });

describe("full months", () => {
  it("counts 1, 2 and 3 months and leaves out the current one", () => {
    const oct = spend("2026-10-01", 100);
    const nov = spend("2026-11-15", 100);
    const sep = spend("2026-09-02", 100);
    const dec = spend("2026-12-02", 100);
    expect(fullMonths([nov, dec], today)).toEqual([]);
    expect(fullMonths([oct, dec], today)).toEqual(["2026-10"]);
    expect(fullMonths([oct, nov, dec], today)).toEqual(["2026-10", "2026-11"]);
    expect(fullMonths([sep, oct, nov], today)).toEqual(["2026-09", "2026-10", "2026-11"]);
  });
  it("counts the first month when entries start by day 3, not from day 4", () => {
    expect(fullMonths([spend("2026-11-03", 100)], today)).toEqual(["2026-11"]);
    expect(fullMonths([spend("2026-11-04", 100)], today)).toEqual([]);
  });
  it("skips a month without expenses and ignores income and future entries", () => {
    const list = [spend("2026-09-01", 100), spend("2026-11-10", 100), tx({ type: "income", date: "2026-10-05" }), spend("2027-01-01", 100)];
    expect(fullMonths(list, today)).toEqual(["2026-09", "2026-11"]);
  });
});

describe("rising expenses", () => {
  const base = [spend("2026-09-01", 50_000), spend("2026-10-01", 50_000)];

  it("needs two full months, and three for last month", () => {
    const one = risingExpenses([spend("2026-11-01", 100)], [], today);
    expect(one).toMatchObject({ have: 1, compared: false, lastMonth: null, thisMonth: [] });
    const two = risingExpenses([spend("2026-10-01", 100), spend("2026-11-01", 90_000)], [], today);
    expect(two).toMatchObject({ have: 2, compared: true, lastMonth: null });
  });

  it("takes at least 10% and at least 50 shekels", () => {
    const at = (nov: number) => risingExpenses([...base, spend("2026-11-01", nov)], [], today).lastMonth?.lines;
    expect(at(55_000)).toEqual([{ category: "groceries", nowAgorot: 55_000, usualAgorot: 50_000 }]);
    expect(at(54_999)).toEqual([]);
    const small = [spend("2026-09-01", 10_000), spend("2026-10-01", 10_000), spend("2026-11-01", 14_999)];
    expect(risingExpenses(small, [], today).lastMonth?.lines).toEqual([]);
  });

  it("lists a new category, the biggest rise first", () => {
    const list = [...base, spend("2026-11-01", 60_000), spend("2026-11-02", 30_000, "fun")];
    expect(risingExpenses(list, [], today).lastMonth?.lines).toEqual([
      { category: "fun", nowAgorot: 30_000, usualAgorot: 0 },
      { category: "groceries", nowAgorot: 60_000, usualAgorot: 50_000 },
    ]);
  });

  it("shows this month only above the average, without future entries", () => {
    const list = [...base, spend("2026-11-01", 50_000), spend("2026-12-02", 40_000), spend("2026-12-30", 90_000)];
    expect(risingExpenses(list, [], today).thisMonth).toEqual([]);
    expect(risingExpenses([...list, spend("2026-12-03", 20_000)], [], today).thisMonth).toEqual([
      { category: "groceries", nowAgorot: 60_000, usualAgorot: 50_000 },
    ]);
  });

  it("shows every price increase of an open payment, however small, without money owed to me", () => {
    const pair = (id: string, up: number, kind: "bill" | "owed_to_me" = "bill") => [
      bill({ id: `${id}0`, kind, amountAgorot: 10_000, paidAt: "2026-11-01T10:00:00Z" }),
      bill({ id: `${id}1`, kind, name: id, amountAgorot: 10_000 + up, previousId: `${id}0`, repeat: "monthly" }),
    ];
    const list = [...pair("a", 1), ...pair("b", 300), ...pair("c", 200), ...pair("d", 100), ...pair("e", 500, "owed_to_me")];
    const found = risingExpenses([], list, today);
    expect(found.compared).toBe(false);
    expect(found.payments.map((p) => p.name)).toEqual(["b", "c", "d", "a"]);
  });
});

describe("suggested limits", () => {
  const limit: Budget = { id: "b", category: "fun", limitAgorot: 1_000 };

  it("needs two full months", () => {
    expect(suggestLimits([spend("2026-11-01", 100)], [], today)).toEqual({ have: 1, months: 0, rows: [] });
  });

  it("rounds the average up to 50 shekels and leaves out categories with a limit", () => {
    const list = [
      spend("2026-10-01", 10_000), spend("2026-11-01", 10_001), spend("2026-11-01", 90_000, "fun"),
      spend("2026-11-01", 100, "transport"),
    ];
    expect(suggestLimits(list, [limit], today)).toEqual({
      have: 2,
      months: 2,
      rows: [
        { category: "groceries", agorot: 15_000 },
        { category: "transport", agorot: 5_000 },
      ],
    });
  });

  it("averages at most the last three months", () => {
    const list = [spend("2026-08-01", 900_000), ...["09", "10", "11"].map((m) => spend(`2026-${m}-01`, 20_000))];
    expect(suggestLimits(list, [], today)).toMatchObject({ months: 3, rows: [{ category: "groceries", agorot: 20_000 }] });
  });
});
