import type { Repeat } from "./types";

export interface YMD {
  y: number;
  m: number; // 1-12
  d: number;
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Returns null unless the text is a real calendar date in YYYY-MM-DD form. */
export function parseISODate(text: string): YMD | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, "0");
}

export function toISODate({ y, m, d }: YMD): string {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

const israelDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Jerusalem",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

/** The calendar day in Israel at a moment in time, wherever the phone is. */
export function israelDate(at: Date): string {
  const part = (type: string) => Number(israelDay.formatToParts(at).find((p) => p.type === type)?.value);
  return toISODate({ y: part("year"), m: part("month"), d: part("day") });
}

/** Today in Israel. */
export function todayISO(now: Date = new Date()): string {
  return israelDate(now);
}

function toUTC(iso: string): number {
  const p = parseISODate(iso);
  if (!p) throw new Error(`Invalid date: ${iso}`);
  return Date.UTC(p.y, p.m - 1, p.d);
}

export function addDays(iso: string, days: number): string {
  const date = new Date(toUTC(iso) + days * 86_400_000);
  return toISODate({ y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() });
}

/** Whole days from `b` to `a` (positive when `a` is later). */
export function diffDays(a: string, b: string): number {
  return Math.round((toUTC(a) - toUTC(b)) / 86_400_000);
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

/**
 * Next due date of a repeating bill. `anchorDay` is the day of month of the first bill in the
 * series, so a bill due on the 31st returns to the 31st after a short month (CLAUDE.md rule).
 */
export function nextDueDate(anchorDay: number, currentISO: string, repeat: Repeat): string {
  const cur = parseISODate(currentISO);
  if (!cur) throw new Error(`Invalid date: ${currentISO}`);
  if (repeat === "weekly") return addDays(currentISO, 7);
  if (repeat === "monthly") {
    const y = cur.m === 12 ? cur.y + 1 : cur.y;
    const m = cur.m === 12 ? 1 : cur.m + 1;
    return toISODate({ y, m, d: Math.min(anchorDay, daysInMonth(y, m)) });
  }
  if (repeat === "yearly") {
    const y = cur.y + 1;
    return toISODate({ y, m: cur.m, d: Math.min(anchorDay, daysInMonth(y, cur.m)) });
  }
  return currentISO;
}

/** DD/MM/YYYY, the Israeli convention, for every UI language. */
export function formatDate(iso: string): string {
  const p = parseISODate(iso);
  if (!p) return iso;
  return `${pad(p.d)}/${pad(p.m)}/${pad(p.y, 4)}`;
}
