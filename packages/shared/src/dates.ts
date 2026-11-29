type Repeat = "none" | "weekly" | "monthly" | "yearly";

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

export function addDays(iso: string, days: number): string {
  const p = parseISODate(iso);
  if (!p) throw new Error("Invalid date");
  const date = new Date(Date.UTC(p.y, p.m - 1, p.d) + days * 86_400_000);
  return toISODate({ y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() });
}

/**
 * Next due date of a repeating bill. `anchorDay` is the day of month of the first bill in the
 * series, so a bill due on the 31st returns to the 31st after a short month (CLAUDE.md rule).
 */
export function nextDueDate(anchorDay: number, currentISO: string, repeat: Repeat): string {
  const cur = parseISODate(currentISO);
  if (!cur) throw new Error("Invalid date");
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
