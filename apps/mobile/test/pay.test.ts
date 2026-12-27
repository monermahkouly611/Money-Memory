import { describe, expect, it } from "vitest";
import en from "../src/i18n/en.json";
import { doneNotice, payState } from "../src/lib/pay";
import { needsAttention } from "../src/lib/summary";
import { addDays } from "../src/lib/dates";
import type { Obligation, Repeat } from "../src/lib/types";
import { bill } from "./factories";

const TODAY = "2026-12-27";
const PAID_TODAY = "2026-12-27T10:00:00.000Z";

/** A paid item and the next one it created. */
function pair(over: Partial<Obligation>): [Obligation, Obligation] {
  const previous = bill({ ...over, dueDate: TODAY, paidAt: PAID_TODAY });
  return [previous, bill({ ...over, previousId: previous.id })];
}

describe("pay state", () => {
  const windows: [Repeat, number][] = [["weekly", 2], ["monthly", 7], ["yearly", 30]];

  it.each(windows)("%s is due at %i days and not one day earlier", (repeat, days) => {
    const at = (n: number) => bill({ repeat, dueDate: addDays(TODAY, n) });
    expect(payState(at(days), [], TODAY)).toEqual({ state: "due" });
    expect(payState(at(days + 1), [], TODAY)).toEqual({ state: "upcoming" });
  });

  it("overdue, due today and not repeating are due", () => {
    expect(payState(bill({ repeat: "monthly", dueDate: addDays(TODAY, -3) }), [], TODAY).state).toBe("due");
    expect(payState(bill({ repeat: "yearly", dueDate: TODAY }), [], TODAY).state).toBe("due");
    expect(payState(bill({ repeat: "none", dueDate: "2030-01-01" }), [], TODAY).state).toBe("due");
  });

  it("a yearly bill paid today shows as paid until its next date is close", () => {
    const [previous, next] = pair({ repeat: "yearly" });
    const item = { ...next, dueDate: "2028-01-10" };
    expect(payState(item, [previous, item], TODAY)).toEqual({ state: "paid", paidOn: TODAY });
  });

  it("never claims to be paid without a paid previous item", () => {
    const [previous, next] = pair({ repeat: "monthly" });
    const item = { ...next, dueDate: "2027-03-01" };
    expect(payState({ ...item, previousId: null }, [previous, item], TODAY)).toEqual({ state: "upcoming" });
    expect(payState(item, [item], TODAY)).toEqual({ state: "upcoming" });
    expect(payState(item, [{ ...previous, paidAt: null }, item], TODAY)).toEqual({ state: "upcoming" });
  });

  it("gives the Israeli day of a payment made just after midnight", () => {
    const [previous, next] = pair({ repeat: "monthly" });
    const item = { ...next, dueDate: "2027-03-01" };
    const late = { ...previous, paidAt: "2026-12-26T22:30:00.000Z" };
    expect(payState(item, [late, item], TODAY)).toEqual({ state: "paid", paidOn: "2026-12-27" });
  });

  it.each(["i_owe", "owed_to_me"] as const)("installments of %s follow the monthly rule", (kind) => {
    const [previous, next] = pair({ kind, repeat: "monthly", installmentNumber: 2, installmentTotal: 4 });
    const item = { ...next, dueDate: "2027-01-27" };
    expect(payState(item, [previous, item], TODAY).state).toBe("paid");
    expect(payState({ ...item, dueDate: "2027-01-03" }, [previous, item], TODAY).state).toBe("due");
  });
});

describe("needs you now", () => {
  it("leaves out a weekly bill just paid and brings it back 2 days before", () => {
    const [previous, next] = pair({ repeat: "weekly" });
    const item = { ...next, dueDate: addDays(TODAY, 7) };
    expect(needsAttention([previous, item], TODAY)).toEqual([]);
    expect(needsAttention([previous, item], addDays(TODAY, 4))).toEqual([]);
    expect(needsAttention([previous, item], addDays(TODAY, 5))).toEqual([item]);
  });

  it("lists a never-paid weekly bill due in 5 days", () => {
    const item = bill({ repeat: "weekly", dueDate: addDays(TODAY, 5) });
    expect(needsAttention([item], TODAY)).toEqual([item]);
  });
});

describe("done message", () => {
  const next = bill({ dueDate: "2027-01-10" });
  const cases = [
    { key: "notice.paid", notice: doneNotice(bill(), null) },
    { key: "notice.received", notice: doneNotice(bill({ kind: "owed_to_me" }), null) },
    { key: "notice.paidNext", notice: doneNotice(bill(), next) },
    { key: "notice.receivedNext", notice: doneNotice(bill({ kind: "owed_to_me" }), next) },
  ];

  it.each(cases)("$key exists in English with exactly its params", ({ key, notice }) => {
    expect(notice.key).toBe(key);
    const text: Record<string, string> = en;
    const holes = [...(text[notice.key] ?? "").matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "");
    expect(holes.sort()).toEqual(Object.keys(notice.params).sort());
  });
});
