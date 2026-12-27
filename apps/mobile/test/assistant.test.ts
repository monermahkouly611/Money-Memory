import { describe, expect, it } from "vitest";
import { answerFor, hasFigure, needsMonthNote, nextWeek, type AssistantData } from "../src/lib/assistant";
import { amountInQuestion, detectIntent, SUGGESTED } from "../src/lib/questions";
import { paymentsBetween } from "../src/lib/summary";
import ar from "../src/i18n/ar.json";
import en from "../src/i18n/en.json";
import he from "../src/i18n/he.json";
import { bill, tx } from "./factories";

const data = (over: Partial<AssistantData> = {}): AssistantData => ({
  today: "2026-12-27", obligations: [], transactions: [], budgets: [], goals: [], ...over,
});
const dates = (list: ReturnType<typeof paymentsBetween>) => list.map((p) => `${p.obligation.name} ${p.date}`);

describe("assistant questions", () => {
  it.each([["en", en], ["he", he], ["ar", ar]] as const)("understands its own suggested questions when typed (%s)", (_code, dict) => {
    const texts: Record<string, string> = dict;
    const wrong = SUGGESTED.filter((intent) => detectIntent(texts[`assistant.q.${intent}`] ?? "") !== intent);
    expect(wrong).toEqual([]);
  });
  it("reads the price", () => {
    expect(detectIntent("can I afford 1,200?")).toBe("afford");
    expect(amountInQuestion("can I afford 1,200?")).toBe(120_000);
    expect(amountInQuestion("אפשר להרשות לעצמי 59.90")).toBe(5_990);
    expect(amountInQuestion("can I afford it?")).toBeNull();
    expect(amountInQuestion("what if I spend 1,200, or not")).toBe(120_000);
    expect(amountInQuestion("هل أستطيع شراء شيء بـ ١٬٢٠٠؟")).toBe(120_000);
    expect(amountInQuestion("can I afford 1.200?")).toBeNull();
  });
});

describe("next week", () => {
  it("is the coming Sunday to Saturday", () => {
    expect(nextWeek("2026-12-27")).toEqual({ from: "2027-01-03", to: "2027-01-09" }); // a Sunday
    expect(nextWeek("2027-01-02")).toEqual({ from: "2027-01-03", to: "2027-01-09" }); // a Saturday
    expect(nextWeek("2026-12-31")).toEqual({ from: "2027-01-03", to: "2027-01-09" });
  });

  it("counts later dates of repeating items, also of a late one, but not the late amount itself", () => {
    const rent = bill({ name: "Rent", dueDate: "2026-12-03", repeat: "monthly", amountAgorot: 400_000 });
    const late = bill({ name: "Late", dueDate: "2026-12-20" });
    const answer = answerFor("nextWeek", data({ obligations: [rent, late] }));
    expect(answer).toMatchObject({ totalAgorot: 400_000, payments: [{ date: "2027-01-03" }] });
  });

  it("repeats weekly items, and leaves out cancelled, paid and owed to me", () => {
    const list = [
      bill({ name: "Weekly", dueDate: "2026-12-20", repeat: "weekly" }),
      bill({ name: "Gone", kind: "subscription", dueDate: "2027-01-04", cancelledAt: "2026-12-01T00:00:00Z" }),
      bill({ name: "Paid", dueDate: "2027-01-04", paidAt: "2026-12-01T00:00:00Z" }),
      bill({ name: "Dani", kind: "owed_to_me", dueDate: "2027-01-04" }),
    ];
    expect(dates(paymentsBetween(list, "2027-01-03", "2027-01-09"))).toEqual(["Weekly 2027-01-03"]);
    expect(dates(paymentsBetween(list, "2027-01-03", "2027-01-17"))).toHaveLength(3);
  });

  it("returns to the day of the first item in the series after a short month", () => {
    const first = bill({ id: "first", dueDate: "2027-01-31", repeat: "monthly", paidAt: "2027-01-31T10:00:00Z" });
    const now = bill({ name: "Now", dueDate: "2027-02-28", repeat: "monthly", previousId: "first" });
    expect(dates(paymentsBetween([first, now], "2027-03-01", "2027-03-31"))).toEqual(["Now 2027-03-31"]);
  });

  it("does not loop on a broken series", () => {
    const a = bill({ id: "a", name: "A", dueDate: "2027-01-04", previousId: "b", repeat: "monthly" });
    const b = bill({ id: "b", previousId: "a", paidAt: "2026-12-01T00:00:00Z", dueDate: "2026-12-04" });
    expect(dates(paymentsBetween([a, b], "2027-01-03", "2027-01-09"))).toEqual(["A 2027-01-04"]);
  });

  it("stops a payment plan at its last payment", () => {
    const loan = bill({ kind: "i_owe", name: "Loan", dueDate: "2026-12-05", repeat: "monthly", installmentNumber: 2, installmentTotal: 3 });
    expect(dates(paymentsBetween([loan], "2026-12-01", "2027-06-30"))).toEqual(["Loan 2026-12-05", "Loan 2027-01-05"]);
  });
});

describe("answers", () => {
  it("adds a total to what is due, without money owed to me or an item just paid ahead", () => {
    const list = [
      bill({ dueDate: "2026-12-20" }),
      bill({ dueDate: "2027-01-03" }),
      bill({ kind: "owed_to_me", dueDate: "2026-12-28" }),
      bill({ id: "old", dueDate: "2026-12-26", repeat: "weekly", paidAt: "2026-12-26T10:00:00Z" }),
      bill({ dueDate: "2027-01-02", repeat: "weekly", previousId: "old" }),
    ];
    expect(answerFor("due", data({ obligations: list }))).toMatchObject({ totalAgorot: 20_000 });
  });

  it("lists subscriptions by their yearly cost", () => {
    const list = [
      bill({ kind: "subscription", name: "Month", amountAgorot: 1_000, repeat: "monthly" }),
      bill({ kind: "subscription", name: "Year", amountAgorot: 20_000, repeat: "yearly" }),
    ];
    expect(answerFor("subsYear", data({ obligations: list }))).toMatchObject({
      totalAgorot: 32_000, items: [{ name: "Year" }, { name: "Month" }],
    });
  });

  const money = [tx({ type: "income", date: "2026-12-01", amountAgorot: 100_050 })];
  const bills = [bill({ dueDate: "2026-12-30", amountAgorot: 20_000 })];
  const history = [tx({ date: "2026-11-01", amountAgorot: 310_000 }), tx({ type: "income", date: "2026-12-01", amountAgorot: 100_000 })];

  it("says whether an amount can be saved", () => {
    const at = (amount: number) => answerFor("saveAmount", data({ transactions: money, obligations: bills }), amount);
    expect(at(80_000)).toMatchObject({ result: { verdict: "yes" }, leftAgorot: 80_000, hasSavedGoals: false });
    expect(at(90_000)).toMatchObject({ result: { verdict: "no" } });
    expect(answerFor("saveAmount", data({ transactions: history }), 95_000)).toMatchObject({ result: { verdict: "tight" } });
  });

  it("handles no amount, no income and money in goals", () => {
    expect(answerFor("saveAmount", data({ transactions: money }))).toMatchObject({ amountAgorot: null, result: null });
    const goals = [{ id: "g", name: "G", targetAgorot: 100, savedAgorot: 50, targetDate: null }];
    expect(answerFor("saveAmount", data({ goals }), 100)).toMatchObject({
      forecast: { incomeMissing: true }, leftAgorot: null, hasSavedGoals: true,
    });
  });

  it("notes another period only on answers about this month", () => {
    expect(needsMonthNote("what did I spend last month", "spending", "2026-12-27")).toBe(true);
    expect(needsMonthNote("can I afford 500 next week", "afford", "2026-12-27")).toBe(true);
    expect(needsMonthNote("bills next week", "nextWeek", "2026-12-27")).toBe(false);
    expect(needsMonthNote("May I save 1,000?", "saveAmount", "2026-12-27")).toBe(false);
  });

  it("has no figure to warn about when nothing was calculated", () => {
    const empty = data();
    for (const intent of ["left", "afford", "saveAmount", "rising", "limits", "subsYear"] as const) {
      expect([intent, hasFigure(answerFor(intent, empty))]).toEqual([intent, false]);
    }
    expect(hasFigure(answerFor("saveAmount", empty, 100))).toBe(false); // no income
    const months = [tx({ date: "2026-10-01" }), tx({ date: "2026-11-01" })];
    expect(hasFigure(answerFor("rising", data({ transactions: months })))).toBe(false);
    const budgets = [{ id: "b", category: "groceries" as const, limitAgorot: 100 }];
    expect(hasFigure(answerFor("limits", data({ transactions: months, budgets })))).toBe(false);
    expect(hasFigure(answerFor("limits", data({ transactions: months })))).toBe(true);
    const up = [
      bill({ id: "p", paidAt: "2026-11-01T10:00:00Z" }),
      bill({ previousId: "p", amountAgorot: 20_000, repeat: "monthly" }),
    ];
    expect(hasFigure(answerFor("rising", data({ obligations: up })))).toBe(true);
  });
});
