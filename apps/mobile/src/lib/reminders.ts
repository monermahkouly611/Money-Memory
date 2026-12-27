import { addDays, israelMoment } from "./dates";
import { isOpen } from "./summary";
import type { Obligation } from "./types";

/** iPhones keep at most 64 scheduled notifications. The nearest ones are scheduled again every time the app opens. */
export const MAX_SCHEDULED = 60;
const HOUR = 9;

export interface ReminderPrefs {
  enabled: boolean;
  bills: boolean;
  subscriptions: boolean;
  debts: boolean;
  /** Show the name and the amount on the lock screen. Off until the person asks for it. */
  showDetails: boolean;
}

export const DEFAULT_PREFS: ReminderPrefs = { enabled: false, bills: true, subscriptions: true, debts: true, showDetails: false };

/** Reads saved settings. Anything unknown or damaged falls back to the default. */
export function parsePrefs(saved: string | null): ReminderPrefs {
  if (!saved) return DEFAULT_PREFS;
  try {
    const data: unknown = JSON.parse(saved);
    if (typeof data !== "object" || data === null) return DEFAULT_PREFS;
    const read = (key: keyof ReminderPrefs) => {
      const value = (data as Partial<Record<keyof ReminderPrefs, unknown>>)[key];
      return typeof value === "boolean" ? value : DEFAULT_PREFS[key];
    };
    return {
      enabled: read("enabled"),
      bills: read("bills"),
      subscriptions: read("subscriptions"),
      debts: read("debts"),
      showDetails: read("showDetails"),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export interface Reminder {
  /** Stable, so the same reminder is never scheduled twice. */
  id: string;
  at: Date;
  when: "soon" | "today";
  item: Obligation;
}

function wanted(o: Obligation, prefs: ReminderPrefs): boolean {
  if (o.kind === "bill") return prefs.bills;
  if (o.kind === "subscription") return prefs.subscriptions;
  return prefs.debts;
}

/** Every reminder still ahead: two days before and on the due date, at 09:00 Israel time, nearest first. */
export function planReminders(obligations: readonly Obligation[], prefs: ReminderPrefs, now: Date): Reminder[] {
  if (!prefs.enabled) return [];
  return obligations
    .filter((o) => isOpen(o) && wanted(o, prefs))
    .flatMap((item): Reminder[] => [
      { id: `${item.id}:soon`, at: israelMoment(addDays(item.dueDate, -2), HOUR), when: "soon", item },
      { id: `${item.id}:today`, at: israelMoment(item.dueDate, HOUR), when: "today", item },
    ])
    .filter((r) => r.at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_SCHEDULED);
}
