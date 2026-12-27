import { parseISODate, toISODate, todayISO } from "./dates";
import { AMOUNT_TOKEN, normalizeDigits, parseAmountToken } from "./money";
import type { Category } from "./types";

export interface ParsedSms {
  type: "expense" | "income";
  amountAgorot: number;
  merchant: string;
  date: string;
  category: Category;
}

// The number is taken whole (lookahead plus back-reference), so the check after it cannot shorten it: a date that
// follows the sign, as in "45.90 ₪ 27/12/2026", is never read as an amount.
const AMOUNT_BEFORE = new RegExp(`(?:₪|NIS|ILS)\\s*(?=(${AMOUNT_TOKEN}))\\1(?![\\d/])`, "i");
const AMOUNT_AFTER = new RegExp(`(${AMOUNT_TOKEN})\\s*(?:₪|ש"ח|ש״ח|שח|שקל|שקלים|شيكل|شيقل|NIS|ILS|shekels?)`, "i");

const MERCHANT_PATTERNS: readonly RegExp[] = [
  /(?:בבית עסק|בית עסק|אצל)\s*[:\-]?\s*([^.,\n]+?)(?=\s+(?:בתאריך|ב-?\d|ב־?\d|on\s)|[.,\n]|$)/i,
  /\bat\s+([^.,\n]+?)(?=\s+on\s|\s+\d{1,2}[/.]\d{1,2}|[.,\n]|$)/i,
  /(?:عند|لدى)\s+([^.,\n]+?)(?=\s+(?:بتاريخ|في\s)|[.,\n]|$)/,
];

const INCOME_WORDS = /(הופקד|זיכוי|משכורת|deposit|credited|received|salary|إيداع|تم إيداع)/i;

const CATEGORY_WORDS: ReadonlyArray<readonly [Category, RegExp]> = [
  ["groceries", /(שופרסל|רמי לוי|מגה|ויקטורי|יוחננוף|סופר\b|שוק|supermarket|grocer|market|بقالة|سوبرماركت)/i],
  ["transport", /(פז\b|סונול|דלק|דור אלון|רב[- ]?קו|גט\b|gett|uber|מוניות|חניה|fuel|gas station|parking|وقود|بنزين)/i],
  ["eating_out", /(קפה|קופי|מסעדה|פיצה|וולט|wolt|מקדונלד|בורגר|cafe|coffee|restaurant|pizza|burger|مطعم|قهوة)/i],
  ["health", /(סופר[- ]?פארם|בית מרקחת|מכבי|כללית|מאוחדת|לאומית|רופא|pharm|clinic|doctor|صيدلية|عيادة)/i],
  ["housing", /(שכירות|ארנונה|ועד בית|חשמל|מים\b|גז\b|rent|electric|water bill|إيجار|كهرباء)/i],
  ["fun", /(נטפליקס|netflix|spotify|קולנוע|סינמה|cinema|yes planet|משחק|game|سينما)/i],
];

function guessCategory(text: string): Category {
  for (const [category, pattern] of CATEGORY_WORDS) {
    if (pattern.test(text)) return category;
  }
  return "other";
}

function dateFromText(text: string, today: string): string {
  const match = /(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/.exec(text);
  if (!match) return today;
  const d = Number(match[1]);
  const m = Number(match[2]);
  const rawYear = Number(match[3]);
  const y = match[3] && match[3].length === 2 ? 2000 + rawYear : rawYear;
  const iso = toISODate({ y, m, d });
  return parseISODate(iso) ? iso : today;
}

function readAmount(pattern: RegExp, text: string): number | null {
  const token = pattern.exec(text)?.[1];
  return token ? parseAmountToken(token) : null;
}

/**
 * Reads a bank text message: amount, merchant, date and a category guess. Runs on the phone only.
 * Returns null when no amount can be found.
 */
export function parseSms(text: string, today: string = todayISO()): ParsedSms | null {
  const clean = normalizeDigits(text).replace(/\s+/g, " ").trim();
  if (clean.length === 0) return null;
  const amountAgorot = readAmount(AMOUNT_BEFORE, clean) ?? readAmount(AMOUNT_AFTER, clean);
  if (amountAgorot === null) return null;

  let merchant = "";
  for (const pattern of MERCHANT_PATTERNS) {
    const found = pattern.exec(clean)?.[1];
    if (found) {
      merchant = found.trim().slice(0, 60);
      break;
    }
  }
  return {
    type: INCOME_WORDS.test(clean) ? "income" : "expense",
    amountAgorot,
    merchant,
    date: dateFromText(clean, today),
    category: guessCategory(`${merchant} ${clean}`),
  };
}
