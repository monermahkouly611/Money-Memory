import { addDays, monthKey, nextDueDate } from "./dates";
import { isOpen, shiftMonth, yearlyEquivalent } from "./summary";
import type { Obligation, Transaction } from "./types";

/** Something the app noticed in the person's own entries. Always a question or a fact, never an automatic change. */
export type Insight =
  | { kind: "priceUp"; id: string; name: string; fromAgorot: number; toAgorot: number; obligation: Obligation }
  | { kind: "duplicateSub"; id: string; name: string; yearlyAgorot: number }
  | { kind: "chargedTwice"; id: string; name: string; amountAgorot: number; date: string; transaction: Transaction }
  | { kind: "looksMonthly"; id: string; name: string; amountAgorot: number; lastDate: string; nextDate: string };

/** "  Netflix " and "NETFLIX" are the same name. */
export function sameName(name: string): string {
  return name.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

/** Price of a repeating payment compared with the one before it. Null when it did not go up. */
export function priceIncrease(o: Obligation, all: readonly Obligation[]): { fromAgorot: number; toAgorot: number } | null {
  if (o.previousId === null || o.installmentTotal !== null) return null;
  const before = all.find((x) => x.id === o.previousId);
  if (!before || o.amountAgorot <= before.amountAgorot) return null;
  return { fromAgorot: before.amountAgorot, toAgorot: o.amountAgorot };
}

const CHARGED_TWICE_DAYS = 14;
const MONTHS_IN_A_ROW = 3;

export function findInsights(
  transactions: readonly Transaction[],
  obligations: readonly Obligation[],
  today: string,
): Insight[] {
  const found: Insight[] = [];
  const open = obligations.filter(isOpen);

  // The same purchase entered or charged twice on one day, recently.
  const seen = new Set<string>();
  const since = addDays(today, -CHARGED_TWICE_DAYS);
  for (const t of transactions) {
    if (t.type !== "expense" || t.date < since || t.date > today) continue;
    const key = `${sameName(t.name)}|${t.amountAgorot}|${t.date}`;
    const id = `twice:${key}`;
    if (!seen.has(key)) seen.add(key);
    else if (!found.some((x) => x.id === id)) {
      found.push({ kind: "chargedTwice", id, name: t.name, amountAgorot: t.amountAgorot, date: t.date, transaction: t });
    }
  }

  for (const o of open) {
    if (o.kind !== "subscription") continue;
    const up = priceIncrease(o, obligations);
    if (up) found.push({ kind: "priceUp", id: `up:${o.id}`, name: o.name, ...up, obligation: o });
  }

  const subs = new Map<string, Obligation[]>();
  for (const o of open) {
    if (o.kind === "subscription") subs.set(sameName(o.name), [...(subs.get(sameName(o.name)) ?? []), o]);
  }
  for (const [name, list] of subs) {
    const [first, ...rest] = list;
    if (!first || rest.length === 0) continue;
    const yearlyAgorot = rest.reduce((sum, o) => sum + yearlyEquivalent(o), 0);
    found.push({ kind: "duplicateSub", id: `dup:${name}`, name: first.name, yearlyAgorot });
  }

  // An expense with the same name once a month, three months in a row, about the same amount: probably a bill.
  const known = new Set(open.map((o) => sameName(o.name)));
  const groups = new Map<string, Transaction[]>();
  for (const t of transactions) {
    if (t.type === "expense" && t.date <= today) groups.set(sameName(t.name), [...(groups.get(sameName(t.name)) ?? []), t]);
  }
  for (const [name, list] of groups) {
    if (known.has(name)) continue;
    const last = list.reduce((a, b) => (b.date > a.date ? b : a));
    const lastMonth = monthKey(last.date);
    // It stopped if it is missing this month and last month.
    if (lastMonth < shiftMonth(monthKey(today), -1)) continue;
    const months = Array.from({ length: MONTHS_IN_A_ROW }, (_, i) => list.filter((t) => monthKey(t.date) === shiftMonth(lastMonth, -i)));
    if (!months.every((m) => m.length === 1)) continue;
    const amounts = months.flat().map((t) => t.amountAgorot);
    if (Math.max(...amounts) > Math.min(...amounts) * 1.1) continue;
    found.push({
      kind: "looksMonthly",
      id: `monthly:${name}`,
      name: last.name,
      amountAgorot: last.amountAgorot,
      lastDate: last.date,
      nextDate: nextDueDate(Number(last.date.slice(8, 10)), last.date, "monthly"),
    });
  }
  return found;
}
