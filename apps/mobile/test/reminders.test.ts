import { describe, expect, it } from "vitest";
import { addDays, israelMoment } from "../src/lib/dates";
import { formatSigned } from "../src/lib/money";
import { DEFAULT_PREFS, MAX_SCHEDULED, parsePrefs, planReminders } from "../src/lib/reminders";
import { bill } from "./factories";

const on = { ...DEFAULT_PREFS, enabled: true };
const now = new Date("2026-12-23T08:00:00Z"); // 10:00 in Israel
const times = (...args: Parameters<typeof planReminders>) => planReminders(...args).map((r) => `${r.when} ${r.at.toISOString()}`);

describe("reminders", () => {
  it("09:00 in Israel is 07:00 UTC in winter and 06:00 in summer, also on the days the clock changes", () => {
    expect(israelMoment("2026-12-25", 9).toISOString()).toBe("2026-12-25T07:00:00.000Z");
    expect(israelMoment("2026-07-01", 9).toISOString()).toBe("2026-07-01T06:00:00.000Z");
    expect(israelMoment("2027-03-26", 9).toISOString()).toBe("2027-03-26T06:00:00.000Z");
    expect(israelMoment("2027-10-31", 9).toISOString()).toBe("2027-10-31T07:00:00.000Z");
  });
  it("two days before and on the day", () => {
    expect(times([bill({ dueDate: "2026-12-28" })], on, now)).toEqual(["soon 2026-12-26T07:00:00.000Z", "today 2026-12-28T07:00:00.000Z"]);
  });
  it("skips times that passed, and paid or cancelled items", () => {
    expect(times([bill({ dueDate: "2026-12-24" })], on, now)).toEqual(["today 2026-12-24T07:00:00.000Z"]);
    expect(times([bill({ dueDate: "2026-12-23" })], on, now)).toEqual([]);
    const later = { dueDate: "2027-01-10" };
    expect(times([bill({ ...later, paidAt: "2026-12-20T00:00:00Z" }), bill({ ...later, kind: "subscription", cancelledAt: "2026-12-20T00:00:00Z" })], on, now)).toEqual([]);
  });
  it("respects the switches", () => {
    const all = [bill({ dueDate: "2027-01-10" }), bill({ kind: "subscription", dueDate: "2027-01-11" }), bill({ kind: "owed_to_me", dueDate: "2027-01-12" })];
    expect(planReminders(all, DEFAULT_PREFS, now)).toEqual([]);
    expect(planReminders(all, on, now)).toHaveLength(6);
    expect(planReminders(all, { ...on, bills: false, debts: false }, now).every((r) => r.item.kind === "subscription")).toBe(true);
  });
  it("keeps the nearest 60 because iPhones hold 64, without repeating an id", () => {
    const many = Array.from({ length: 100 }, (_, i) => bill({ dueDate: addDays("2027-06-01", -i) }));
    const plan = planReminders(many, on, now);
    expect(plan).toHaveLength(MAX_SCHEDULED);
    expect(new Set(plan.map((r) => r.id)).size).toBe(MAX_SCHEDULED);
    expect(plan[0]?.item.dueDate).toBe("2027-02-22");
  });
  it("damaged settings fall back to the default, with details hidden", () => {
    expect(parsePrefs("{oops")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{"enabled":true,"showDetails":"yes"}')).toEqual({ ...DEFAULT_PREFS, enabled: true });
  });
  it("signs stay in front of the amount", () => {
    expect(formatSigned("-", 1_800)).toBe("\u2066-₪18\u2069");
  });
});
