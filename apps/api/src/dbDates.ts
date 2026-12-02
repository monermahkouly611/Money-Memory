import { parseISODate, toISODate } from "@money-memory/shared";

/** A DATE column comes back as a Date at midnight UTC; the API speaks YYYY-MM-DD. */
export function isoOfDbDate(date: Date): string {
  return toISODate({ y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() });
}

export function dbDateOf(iso: string): Date {
  const p = parseISODate(iso);
  if (!p) throw new Error("Invalid date");
  return new Date(Date.UTC(p.y, p.m - 1, p.d));
}
