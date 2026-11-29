export type EmailCheck =
  | { ok: true }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "typo"; suggestion: string };

// Stricter than "has an @ and a dot": a real local part, a domain made of labels, and a letters-only ending.
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

// Providers people use most in Israel. A domain very close to one of these, but not equal, is almost always a typo.
const COMMON_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "icloud.com",
  "walla.co.il",
  "walla.com",
  "yahoo.co.il",
  "live.com",
  "msn.com",
  "bezeqint.net",
  "012.net.il",
  "netvision.net.il",
  "gmx.com",
  "mail.com",
  "me.com",
  "aol.com",
  "ymail.com",
  "hotmail.co.il",
  "outlook.co.il",
  "proton.me",
  "protonmail.com",
];

function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => [i, ...Array<number>(cols - 1).fill(0)]);
  for (let j = 1; j < cols; j += 1) d[0]![j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
    }
  }
  return d[rows - 1]![cols - 1]!;
}

/** Checks the shape of an email address and catches typos of common providers (gmil.xom, gmail.con). */
export function checkEmail(raw: string): EmailCheck {
  const email = raw.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.includes("..")) return { ok: false, reason: "invalid" };
  const at = email.lastIndexOf("@");
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (COMMON_DOMAINS.includes(domain)) return { ok: true };
  let best: { domain: string; distance: number } | null = null;
  for (const known of COMMON_DOMAINS) {
    const distance = editDistance(domain, known);
    if (distance <= 2 && (best === null || distance < best.distance)) best = { domain: known, distance };
  }
  if (best) return { ok: false, reason: "typo", suggestion: `${local}@${best.domain}` };
  return { ok: true };
}
