import { diffDays, formatDate, israelDate } from "./dates";
import type { Obligation, Repeat } from "./types";

/** A repeating item is "close" when it is due in at most this many days. Each window is shorter than its cycle. */
export const PAY_WINDOW_DAYS: Readonly<Record<Exclude<Repeat, "none">, number>> = {
  weekly: 2,
  monthly: 7,
  yearly: 30,
};

export type PayState = { state: "due" } | { state: "paid"; paidOn: string } | { state: "upcoming" };

/**
 * How an open item should look: `due` asks for payment, `paid` means the one before it was paid and this one is not
 * close yet, `upcoming` is not close and has no paid one before it. Pass the full list, not a filtered one.
 */
export function payState(item: Obligation, all: readonly Obligation[], today: string): PayState {
  if (item.repeat === "none" || diffDays(item.dueDate, today) <= PAY_WINDOW_DAYS[item.repeat]) return { state: "due" };
  const previous = item.previousId === null ? undefined : all.find((o) => o.id === item.previousId);
  if (!previous || previous.paidAt === null) return { state: "upcoming" };
  return { state: "paid", paidOn: israelDate(new Date(previous.paidAt)) };
}

export interface DoneNotice {
  key: "notice.paid" | "notice.received" | "notice.paidNext" | "notice.receivedNext";
  params: Record<string, string>;
}

/** The message after marking `item` done. `next` is the item a repeating one created, or null. */
export function doneNotice(item: Obligation, next: Obligation | null): DoneNotice {
  const received = item.kind === "owed_to_me";
  if (next === null) return { key: received ? "notice.received" : "notice.paid", params: { name: item.name } };
  return {
    key: received ? "notice.receivedNext" : "notice.paidNext",
    params: { name: item.name, date: formatDate(next.dueDate) },
  };
}
